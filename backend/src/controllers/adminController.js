// src/controllers/adminController.js
const { pool } = require('../config/database');
const logger = require('../config/logger');

// POST /api/admin/reset
const resetData = async (req, res, next) => {
  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Delete all financial data but keep users
      await client.query('DELETE FROM notifications WHERE user_id != $1', [req.user.id]);
      await client.query('DELETE FROM savings_goals WHERE user_id != $1', [req.user.id]);
      await client.query('DELETE FROM budget_history');
      await client.query('DELETE FROM budgets WHERE user_id != $1', [req.user.id]);
      await client.query('DELETE FROM transactions WHERE user_id != $1', [req.user.id]);

      // Reset own data
      if (req.query.resetAll === 'true') {
        await client.query('DELETE FROM notifications WHERE user_id = $1', [req.user.id]);
        await client.query('DELETE FROM savings_goals WHERE user_id = $1', [req.user.id]);
        await client.query('DELETE FROM budgets WHERE user_id = $1', [req.user.id]);
        await client.query('DELETE FROM transactions WHERE user_id = $1', [req.user.id]);
      }

      await client.query('COMMIT');
      logger.warn(`Admin ${req.user.email} performed data reset`);
      res.json({ success: true, message: 'Financial data reset successfully. Admin user preserved.' });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/stats
const getStats = async (req, res, next) => {
  try {
    const [users, transactions, budgets] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM users'),
      pool.query('SELECT COUNT(*), SUM(amount) FROM transactions'),
      pool.query('SELECT COUNT(*) FROM budgets WHERE is_active = true'),
    ]);

    res.json({
      success: true,
      data: {
        total_users: parseInt(users.rows[0].count),
        total_transactions: parseInt(transactions.rows[0].count),
        total_volume: parseFloat(transactions.rows[0].sum) || 0,
        active_budgets: parseInt(budgets.rows[0].count),
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { resetData, getStats };
