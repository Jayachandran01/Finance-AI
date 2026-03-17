// src/controllers/budgetController.js
const { pool } = require('../config/database');
const emailService = require('../services/emailService');
const logger = require('../config/logger');

// GET /api/budgets
const getAll = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    const month = req.query.month || (now.getMonth() + 1);
    const year = req.query.year || now.getFullYear();

    const result = await pool.query(
      `SELECT b.*,
         COALESCE(SUM(t.amount), 0) AS spent,
         ROUND(COALESCE(SUM(t.amount), 0) / b.amount * 100, 2) AS usage_pct
       FROM budgets b
       LEFT JOIN transactions t ON
         t.user_id = b.user_id AND
         t.category = b.category AND
         t.type = 'expense' AND
         EXTRACT(MONTH FROM t.date) = $2 AND
         EXTRACT(YEAR FROM t.date) = $3
       WHERE b.user_id = $1 AND b.is_active = true
       GROUP BY b.id
       ORDER BY b.created_at DESC`,
      [userId, month, year]
    );

    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
};

// POST /api/budgets
const create = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { category, amount, period = 'monthly', start_date, end_date, alert_threshold = 80 } = req.body;

    if (!category || !amount) {
      return res.status(400).json({ success: false, message: 'category and amount are required' });
    }

    const now = new Date();
    const startDate = start_date || new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const endDate = end_date || new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

    const result = await pool.query(
      `INSERT INTO budgets (user_id, category, amount, period, start_date, end_date, alert_threshold)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [userId, category, parseFloat(amount), period, startDate, endDate, alert_threshold]
    );

    res.status(201).json({ success: true, message: 'Budget created', data: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// PUT /api/budgets/:id
const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount, alert_threshold, is_active } = req.body;

    const result = await pool.query(
      `UPDATE budgets SET
        amount = COALESCE($1, amount),
        alert_threshold = COALESCE($2, alert_threshold),
        is_active = COALESCE($3, is_active),
        updated_at = NOW()
       WHERE id = $4 AND user_id = $5 RETURNING *`,
      [amount ? parseFloat(amount) : null, alert_threshold, is_active, id, req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }

    res.json({ success: true, message: 'Budget updated', data: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/budgets/:id
const remove = async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM budgets WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }
    res.json({ success: true, message: 'Budget deleted' });
  } catch (err) {
    next(err);
  }
};

// GET /api/budgets/overview
const getOverview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const result = await pool.query(
      `SELECT
         COUNT(*) AS total_budgets,
         SUM(b.amount) AS total_allocated,
         SUM(COALESCE(t.spent, 0)) AS total_spent
       FROM budgets b
       LEFT JOIN (
         SELECT category, SUM(amount) AS spent
         FROM transactions
         WHERE user_id = $1 AND type = 'expense'
           AND EXTRACT(MONTH FROM date) = $2 AND EXTRACT(YEAR FROM date) = $3
         GROUP BY category
       ) t ON t.category = b.category
       WHERE b.user_id = $1 AND b.is_active = true`,
      [userId, month, year]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, create, update, remove, getOverview };
