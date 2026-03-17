// src/controllers/categoryController.js
const { pool } = require('../config/database');

const ALLOWED_CATEGORIES = [
  'Food', 'Groceries', 'Transportation', 'Fuel', 'Rent', 'Utilities',
  'Internet', 'Entertainment', 'Shopping', 'Health', 'Insurance',
  'Education', 'Investments', 'Savings', 'Subscriptions', 'Travel',
  'Gifts', 'Personal Care', 'Bills', 'Salary', 'Other'
];

const CATEGORY_META = {
  'Food': { color: '#f97316', icon: 'utensils', type: 'expense' },
  'Groceries': { color: '#22c55e', icon: 'shopping-cart', type: 'expense' },
  'Transportation': { color: '#3b82f6', icon: 'car', type: 'expense' },
  'Fuel': { color: '#f59e0b', icon: 'fuel', type: 'expense' },
  'Rent': { color: '#ef4444', icon: 'home', type: 'expense' },
  'Utilities': { color: '#8b5cf6', icon: 'zap', type: 'expense' },
  'Internet': { color: '#06b6d4', icon: 'wifi', type: 'expense' },
  'Entertainment': { color: '#ec4899', icon: 'tv', type: 'expense' },
  'Shopping': { color: '#f43f5e', icon: 'bag', type: 'expense' },
  'Health': { color: '#10b981', icon: 'heart', type: 'expense' },
  'Insurance': { color: '#6366f1', icon: 'shield', type: 'expense' },
  'Education': { color: '#84cc16', icon: 'book', type: 'expense' },
  'Investments': { color: '#14b8a6', icon: 'trending-up', type: 'income' },
  'Savings': { color: '#4ade80', icon: 'piggy-bank', type: 'income' },
  'Subscriptions': { color: '#a855f7', icon: 'repeat', type: 'expense' },
  'Travel': { color: '#0ea5e9', icon: 'plane', type: 'expense' },
  'Gifts': { color: '#fb7185', icon: 'gift', type: 'expense' },
  'Personal Care': { color: '#e879f9', icon: 'sparkles', type: 'expense' },
  'Bills': { color: '#94a3b8', icon: 'file-text', type: 'expense' },
  'Salary': { color: '#32cd32', icon: 'banknote', type: 'income' },
  'Other': { color: '#64748b', icon: 'more-horizontal', type: 'both' },
};

// GET /api/categories
const getAll = async (req, res, next) => {
  try {
    // Return enriched category list with metadata
    const categories = ALLOWED_CATEGORIES.map((name) => ({
      name,
      ...CATEGORY_META[name],
    }));
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
};

// GET /api/categories/spending
const getCategorySpending = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { months = 1 } = req.query;

    const result = await pool.query(
      `SELECT category, type, SUM(amount) AS total, COUNT(*) AS count
       FROM transactions
       WHERE user_id = $1 AND date >= NOW() - INTERVAL '${parseInt(months)} months'
       GROUP BY category, type
       ORDER BY total DESC`,
      [userId]
    );

    // Enrich with metadata
    const enriched = result.rows.map((row) => ({
      ...row,
      total: parseFloat(row.total),
      count: parseInt(row.count),
      color: CATEGORY_META[row.category]?.color || '#64748b',
      icon: CATEGORY_META[row.category]?.icon || 'tag',
    }));

    res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, getCategorySpending, ALLOWED_CATEGORIES, CATEGORY_META };
