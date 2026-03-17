// src/controllers/transactionController.js
const { pool } = require('../config/database');
const logger = require('../config/logger');
const geminiService = require('../services/geminiService');
const insightService = require('../services/insightService');

const ALLOWED_CATEGORIES = [
  'Food', 'Groceries', 'Transportation', 'Fuel', 'Rent', 'Utilities',
  'Internet', 'Entertainment', 'Shopping', 'Health', 'Insurance',
  'Education', 'Investments', 'Savings', 'Subscriptions', 'Travel',
  'Gifts', 'Personal Care', 'Bills', 'Salary', 'Other'
];

// GET /api/transactions
const getAll = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      page = 1, limit = 20, type, category, search,
      startDate, endDate, sortBy = 'date', sortOrder = 'DESC'
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const conditions = ['t.user_id = $1'];
    const params = [userId];
    let paramIdx = 2;

    if (type && ['income', 'expense'].includes(type)) {
      conditions.push(`t.type = $${paramIdx++}`);
      params.push(type);
    }
    if (category) {
      conditions.push(`t.category = $${paramIdx++}`);
      params.push(category);
    }
    if (search) {
      conditions.push(`t.description ILIKE $${paramIdx++}`);
      params.push(`%${search}%`);
    }
    if (startDate) {
      conditions.push(`t.date >= $${paramIdx++}`);
      params.push(startDate);
    }
    if (endDate) {
      conditions.push(`t.date <= $${paramIdx++}`);
      params.push(endDate);
    }

    const allowedSort = ['date', 'amount', 'category', 'created_at'];
    const safeSortBy = allowedSort.includes(sortBy) ? sortBy : 'date';
    const safeSortOrder = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const whereClause = conditions.join(' AND ');

    const [dataResult, countResult] = await Promise.all([
      pool.query(
        `SELECT t.* FROM transactions t WHERE ${whereClause}
         ORDER BY t.${safeSortBy} ${safeSortOrder}
         LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
        [...params, parseInt(limit), offset]
      ),
      pool.query(`SELECT COUNT(*) FROM transactions t WHERE ${whereClause}`, params),
    ]);

    const total = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      data: dataResult.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/transactions
const create = async (req, res, next) => {
  try {
    const userId = req.user.id;
    let { type, amount, description, category, date, source = 'manual', notes } = req.body;

    if (!type || !amount || !description) {
      return res.status(400).json({ success: false, message: 'type, amount, description are required' });
    }
    if (!['income', 'expense'].includes(type)) {
      return res.status(400).json({ success: false, message: 'type must be income or expense' });
    }
    if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'amount must be a positive number' });
    }

    let ml_confidence = null;

    // Auto-categorize with Gemini if no category provided
    if (!category || !ALLOWED_CATEGORIES.includes(category)) {
      try {
        const result = await geminiService.categorizeTransaction(description);
        category = result.category;
        ml_confidence = result.confidence;
      } catch (e) {
        if (e.status === 429 || e.status === 401) {
          throw e;
        }
        logger.warn('Auto-categorization failed, using Other:', e.message);
        category = 'Other';
      }
    }

    const txDate = date || new Date().toISOString().split('T')[0];

    const result = await pool.query(
      `INSERT INTO transactions (user_id, type, amount, description, category, date, source, notes, ml_confidence)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [userId, type, parseFloat(amount), description.trim(), category, txDate, source, notes || null, ml_confidence]
    );

    const transaction = result.rows[0];

    // Run insight checks asynchronously
    insightService.checkInsights(userId).catch((e) => logger.warn('Insight check:', e.message));

    res.status(201).json({ success: true, message: 'Transaction created', data: transaction });
  } catch (err) {
    next(err);
  }
};

// PUT /api/transactions/:id
const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { type, amount, description, category, date, notes } = req.body;

    const existing = await pool.query(
      'SELECT id FROM transactions WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    const result = await pool.query(
      `UPDATE transactions SET
        type = COALESCE($1, type),
        amount = COALESCE($2, amount),
        description = COALESCE($3, description),
        category = COALESCE($4, category),
        date = COALESCE($5, date),
        notes = COALESCE($6, notes),
        updated_at = NOW()
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [type, amount ? parseFloat(amount) : null, description?.trim(), category, date, notes, id, userId]
    );

    res.json({ success: true, message: 'Transaction updated', data: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/transactions/:id
const remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.user.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    res.json({ success: true, message: 'Transaction deleted' });
  } catch (err) {
    next(err);
  }
};

// GET /api/transactions/summary
const getSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { month, year } = req.query;
    const now = new Date();
    const m = month || (now.getMonth() + 1);
    const y = year || now.getFullYear();

    const result = await pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS total_income,
         COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expense,
         COALESCE(COUNT(*), 0) AS transaction_count
       FROM transactions
       WHERE user_id = $1
         AND EXTRACT(MONTH FROM date) = $2
         AND EXTRACT(YEAR FROM date) = $3`,
      [userId, m, y]
    );

    const row = result.rows[0];
    const balance = parseFloat(row.total_income) - parseFloat(row.total_expense);

    res.json({
      success: true,
      data: {
        total_income: parseFloat(row.total_income),
        total_expense: parseFloat(row.total_expense),
        balance,
        transaction_count: parseInt(row.transaction_count),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/transactions/by-category
const getByCategory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { month, year, type = 'expense' } = req.query;
    const now = new Date();
    const m = month || (now.getMonth() + 1);
    const y = year || now.getFullYear();

    const result = await pool.query(
      `SELECT category, SUM(amount) AS total, COUNT(*) AS count
       FROM transactions
       WHERE user_id = $1 AND type = $2
         AND EXTRACT(MONTH FROM date) = $3
         AND EXTRACT(YEAR FROM date) = $4
       GROUP BY category
       ORDER BY total DESC`,
      [userId, type, m, y]
    );

    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
};

// GET /api/transactions/trend
const getTrend = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { months = 6 } = req.query;

    const result = await pool.query(
      `SELECT
         TO_CHAR(date, 'YYYY-MM') AS month,
         SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS income,
         SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expense
       FROM transactions
       WHERE user_id = $1 AND date >= NOW() - INTERVAL '${parseInt(months)} months'
       GROUP BY TO_CHAR(date, 'YYYY-MM')
       ORDER BY month ASC`,
      [userId]
    );

    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
};

// POST /api/transactions/bulk
const bulkCreate = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const { transactions } = req.body;

    if (!transactions || !Array.isArray(transactions) || transactions.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid or empty transactions array' });
    }

    // Auto-categorize rows with missing/invalid categories in parallel
    const categorized = await Promise.all(
      transactions.map(async (tx) => {
        let { type, amount, description, category, date, source = 'import', notes } = tx;
        if (!type || !amount || !description) return null;
        let ml_confidence = null;
        if (!category || !ALLOWED_CATEGORIES.includes(category)) {
          try {
            const result = await geminiService.categorizeTransaction(description);
            category = result.category;
            ml_confidence = result.confidence;
          } catch (err) {
            if (err.status === 429 || err.status === 401) {
              throw err;
            }
            category = 'Other';
          }
        }
        return { type, amount, description, category, date, source, notes, ml_confidence };
      })
    );

    const valid = categorized.filter(Boolean);
    if (valid.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid transactions found' });
    }

    await client.query('BEGIN');
    for (const tx of valid) {
      const txDate = tx.date || new Date().toISOString().split('T')[0];
      await client.query(
        `INSERT INTO transactions (user_id, type, amount, description, category, date, source, notes, ml_confidence)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [userId, tx.type, parseFloat(tx.amount), tx.description.trim(), tx.category, txDate, tx.source, tx.notes || null, tx.ml_confidence]
      );
    }
    await client.query('COMMIT');

    // Run insight checks asynchronously
    insightService.checkInsights(userId).catch((e) => logger.warn('Insight check:', e.message));

    res.status(201).json({ success: true, message: `${valid.length} transactions imported successfully` });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

module.exports = { getAll, create, update, remove, getSummary, getByCategory, getTrend, bulkCreate };
