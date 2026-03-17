// src/services/insightService.js
const { pool } = require('../config/database');
const logger = require('../config/logger');
const emailService = require('./emailService');

/**
 * Rule-based insight engine
 * Checks spending anomalies and creates notifications
 */
const checkInsights = async (userId) => {
  try {
    const now = new Date();
    const thisMonth = now.getMonth() + 1;
    const thisYear = now.getFullYear();
    const lastMonth = thisMonth === 1 ? 12 : thisMonth - 1;
    const lastMonthYear = thisMonth === 1 ? thisYear - 1 : thisYear;

    // ── Rule 1: MoM spending increase > 20% ─────────────────────────────
    const monthlySpend = await pool.query(
      `SELECT
         SUM(CASE WHEN EXTRACT(MONTH FROM date) = $2 AND EXTRACT(YEAR FROM date) = $3 THEN amount ELSE 0 END) AS this_month,
         SUM(CASE WHEN EXTRACT(MONTH FROM date) = $4 AND EXTRACT(YEAR FROM date) = $5 THEN amount ELSE 0 END) AS last_month
       FROM transactions
       WHERE user_id = $1 AND type = 'expense'`,
      [userId, thisMonth, thisYear, lastMonth, lastMonthYear]
    );

    const thisMonthSpend = parseFloat(monthlySpend.rows[0].this_month) || 0;
    const lastMonthSpend = parseFloat(monthlySpend.rows[0].last_month) || 0;

    if (lastMonthSpend > 0 && thisMonthSpend > lastMonthSpend * 1.2) {
      const pct = Math.round((thisMonthSpend - lastMonthSpend) / lastMonthSpend * 100);
      await createNotification(userId, {
        type: 'spending_spike',
        title: 'Spending Increase Detected',
        message: `Your spending this month is ${pct}% higher than last month (₹${thisMonthSpend.toLocaleString()} vs ₹${lastMonthSpend.toLocaleString()}).`,
        severity: pct > 50 ? 'alert' : 'warning',
      });
    }

    // ── Rule 2: Budget usage > 80% ───────────────────────────────────────
    const budgets = await pool.query(
      `SELECT b.id, b.category, b.amount, b.alert_threshold, u.email, u.name,
         COALESCE(SUM(t.amount), 0) AS spent
       FROM budgets b
       JOIN users u ON u.id = b.user_id
       LEFT JOIN transactions t ON t.user_id = b.user_id
         AND t.category = b.category AND t.type = 'expense'
         AND EXTRACT(MONTH FROM t.date) = $2 AND EXTRACT(YEAR FROM t.date) = $3
       WHERE b.user_id = $1 AND b.is_active = true
       GROUP BY b.id, u.email, u.name`,
      [userId, thisMonth, thisYear]
    );

    for (const budget of budgets.rows) {
      const pct = parseFloat(budget.amount) > 0
        ? Math.round((parseFloat(budget.spent) / parseFloat(budget.amount)) * 100)
        : 0;

      if (pct >= budget.alert_threshold) {
        const isExceeded = pct >= 100;
        await createNotification(userId, {
          type: 'budget_alert',
          title: isExceeded ? `Budget Exceeded: ${budget.category}` : `Budget Warning: ${budget.category}`,
          message: `You've used ${pct}% of your ${budget.category} budget this month (₹${parseFloat(budget.spent).toLocaleString()} of ₹${parseFloat(budget.amount).toLocaleString()}).`,
          severity: isExceeded ? 'alert' : 'warning',
          metadata: { category: budget.category, spent: budget.spent, budget: budget.amount, pct },
        });

        // Send email alert (non-blocking)
        emailService.sendBudgetAlert(
          budget.email, budget.name, budget.category,
          parseFloat(budget.spent), parseFloat(budget.amount), pct
        ).catch((e) => logger.warn('Budget alert email failed:', e.message));
      }
    }

    // ── Rule 3: Daily expense spike > 2x rolling 7-day average ───────────
    const recentDaily = await pool.query(
      `SELECT date, SUM(amount) AS daily_total
       FROM transactions
       WHERE user_id = $1 AND type = 'expense' AND date >= NOW() - INTERVAL '8 days'
       GROUP BY date ORDER BY date DESC LIMIT 8`,
      [userId]
    );

    if (recentDaily.rows.length >= 2) {
      const [today, ...rest] = recentDaily.rows;
      const avg = rest.reduce((s, r) => s + parseFloat(r.daily_total), 0) / rest.length;
      const todayTotal = parseFloat(today.daily_total);

      if (avg > 0 && todayTotal > avg * 2) {
        await createNotification(userId, {
          type: 'daily_spike',
          title: 'Unusual Daily Spending',
          message: `Today's spending (₹${todayTotal.toLocaleString()}) is ${Math.round(todayTotal / avg)}x your 7-day daily average (₹${Math.round(avg).toLocaleString()}).`,
          severity: 'warning',
        });
      }
    }

    logger.info(`Insight check complete for user ${userId}`);
  } catch (err) {
    logger.error('Insight service error:', err.message);
  }
};

const createNotification = async (userId, { type, title, message, severity = 'info', metadata = null }) => {
  try {
    // Avoid duplicate notifications (same type today)
    const existing = await pool.query(
      `SELECT id FROM notifications
       WHERE user_id = $1 AND type = $2 AND created_at > NOW() - INTERVAL '24 hours'`,
      [userId, type]
    );
    if (existing.rows.length > 0) return;

    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, severity, metadata)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, type, title, message, severity, metadata ? JSON.stringify(metadata) : null]
    );
  } catch (err) {
    logger.error('Create notification error:', err.message);
  }
};

module.exports = { checkInsights, createNotification };
