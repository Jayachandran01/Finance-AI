// src/controllers/chatbotController.js
const { pool } = require('../config/database');
const geminiService = require('../services/geminiService');
const logger = require('../config/logger');

const sendMessage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const safeQuery = async (sql, params) => {
      try {
        return await pool.query(sql, params);
      } catch (err) {
        logger.warn(`Chatbot DB sub-query failed: ${err.message}`);
        return { rows: [] };
      }
    };

    const [monthlyData, savingsGoals, budgets, topCategories, avgSavingsResult] = await Promise.all([
      safeQuery(
        `SELECT
           COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS total_income,
           COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expense
         FROM transactions
         WHERE user_id = $1 AND EXTRACT(MONTH FROM date) = $2 AND EXTRACT(YEAR FROM date) = $3`,
        [userId, month, year]
      ),
      safeQuery(
        'SELECT name, target_amount, current_amount, deadline FROM savings_goals WHERE user_id = $1 AND is_completed = false',
        [userId]
      ),
      safeQuery(
        'SELECT category, amount FROM budgets WHERE user_id = $1 AND is_active = true',
        [userId]
      ),
      safeQuery(
        `SELECT category, SUM(amount) AS total FROM transactions
         WHERE user_id = $1 AND type = 'expense'
         AND EXTRACT(MONTH FROM date) = $2 AND EXTRACT(YEAR FROM date) = $3
         GROUP BY category ORDER BY total DESC LIMIT 3`,
        [userId, month, year]
      ),
      safeQuery(
        `SELECT AVG(monthly_savings) AS avg_savings FROM (
           SELECT EXTRACT(YEAR FROM date) AS yr, EXTRACT(MONTH FROM date) AS mo,
             SUM(CASE WHEN type='income' THEN amount ELSE 0 END) -
             SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS monthly_savings
           FROM transactions
           WHERE user_id = $1 AND date >= NOW() - INTERVAL '3 months'
           GROUP BY yr, mo
         ) sub`,
        [userId]
      ),
    ]);

    const income = parseFloat(monthlyData.rows[0]?.total_income) || 0;
    const expense = parseFloat(monthlyData.rows[0]?.total_expense) || 0;
    const avgSavings = parseFloat(avgSavingsResult.rows[0]?.avg_savings) || 0;

    const financialData = {
      current_month: `${now.toLocaleString('default', { month: 'long' })} ${year}`,
      total_income_this_month: income,
      total_expense_this_month: expense,
      balance_this_month: income - expense,
      average_monthly_savings: Math.round(avgSavings),
      largest_expense_categories: topCategories.rows.map((row) => ({
        category: row.category,
        amount: parseFloat(row.total),
      })),
      active_savings_goals: savingsGoals.rows,
      active_budgets: budgets.rows.map((budget) => ({
        category: budget.category,
        budget: parseFloat(budget.amount),
      })),
    };

    let response;
    try {
      response = await geminiService.chatbotResponse(message.trim(), financialData);
    } catch (geminiErr) {
      logger.error(`Gemini chatbot error: ${geminiErr.message}`);

      if (geminiErr.status === 429) {
        return res.status(429).json({
          success: false,
          message: 'AI service is temporarily rate-limited. Please try again in a moment.',
        });
      }

      if (geminiErr.status === 401) {
        return res.status(401).json({
          success: false,
          message: 'AI service API key is invalid or unauthorized.',
        });
      }

      response = `I'm having trouble connecting to the AI right now. Based on your data: this month you have Rs.${income.toLocaleString()} income and Rs.${expense.toLocaleString()} in expenses. Please try again shortly.`;
    }

    res.json({ success: true, data: { message: response } });
  } catch (err) {
    logger.error(`Chatbot error: ${err.message}`);
    next(err);
  }
};

module.exports = { sendMessage };
