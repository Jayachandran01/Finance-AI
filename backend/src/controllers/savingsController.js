// src/controllers/savingsController.js
const { pool } = require('../config/database');

// GET /api/savings
const getAll = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT sg.*,
         CASE WHEN sg.target_amount > 0
              THEN ROUND(sg.current_amount / sg.target_amount * 100, 2)
              ELSE 0 END AS progress_pct,
         sg.target_amount - sg.current_amount AS remaining
       FROM savings_goals sg
       WHERE sg.user_id = $1
       ORDER BY sg.created_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
};

// POST /api/savings
const create = async (req, res, next) => {
  try {
    const { name, target_amount, current_amount = 0, deadline, color = '#6366f1', icon = 'target' } = req.body;

    if (!name || !target_amount) {
      return res.status(400).json({ success: false, message: 'name and target_amount are required' });
    }

    const result = await pool.query(
      `INSERT INTO savings_goals (user_id, name, target_amount, current_amount, deadline, color, icon)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [req.user.id, name.trim(), parseFloat(target_amount), parseFloat(current_amount), deadline || null, color, icon]
    );

    res.status(201).json({ success: true, message: 'Savings goal created', data: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// PUT /api/savings/:id
const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, target_amount, current_amount, deadline, color, icon, is_completed } = req.body;

    const result = await pool.query(
      `UPDATE savings_goals SET
        name = COALESCE($1, name),
        target_amount = COALESCE($2, target_amount),
        current_amount = COALESCE($3, current_amount),
        deadline = COALESCE($4, deadline),
        color = COALESCE($5, color),
        icon = COALESCE($6, icon),
        is_completed = COALESCE($7, is_completed),
        updated_at = NOW()
       WHERE id = $8 AND user_id = $9 RETURNING *`,
      [name, target_amount ? parseFloat(target_amount) : null,
       current_amount !== undefined ? parseFloat(current_amount) : null,
       deadline, color, icon, is_completed, id, req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Savings goal not found' });
    }

    res.json({ success: true, message: 'Savings goal updated', data: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/savings/:id
const remove = async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM savings_goals WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Savings goal not found' });
    }
    res.json({ success: true, message: 'Savings goal deleted' });
  } catch (err) {
    next(err);
  }
};

// POST /api/savings/:id/contribute
const contribute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount } = req.body;
    if (!amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'Valid amount required' });
    }

    const result = await pool.query(
      `UPDATE savings_goals
       SET current_amount = LEAST(current_amount + $1, target_amount),
           is_completed = CASE WHEN current_amount + $1 >= target_amount THEN true ELSE false END,
           updated_at = NOW()
       WHERE id = $2 AND user_id = $3 RETURNING *`,
      [parseFloat(amount), id, req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Savings goal not found' });
    }

    res.json({ success: true, message: 'Contribution added', data: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, create, update, remove, contribute };
