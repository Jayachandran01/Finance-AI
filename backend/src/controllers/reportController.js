// src/controllers/reportController.js
const { pool } = require('../config/database');
const logger = require('../config/logger');

// GET /api/reports/summary
const getSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;

    const conditions = ['user_id = $1'];
    const params = [userId];
    let pi = 2;

    if (startDate) { conditions.push(`date >= $${pi++}`); params.push(startDate); }
    if (endDate) { conditions.push(`date <= $${pi++}`); params.push(endDate); }

    const where = conditions.join(' AND ');

    const [summary, byCategory, byMonth] = await Promise.all([
      pool.query(
        `SELECT
           COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS total_income,
           COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expense,
           COUNT(*) AS transaction_count
         FROM transactions WHERE ${where}`,
        params
      ),
      pool.query(
        `SELECT category, type, SUM(amount) AS total, COUNT(*) AS count
         FROM transactions WHERE ${where}
         GROUP BY category, type ORDER BY total DESC`,
        params
      ),
      pool.query(
        `SELECT TO_CHAR(date, 'YYYY-MM') AS month,
           SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS income,
           SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expense
         FROM transactions WHERE ${where}
         GROUP BY TO_CHAR(date, 'YYYY-MM') ORDER BY month ASC`,
        params
      ),
    ]);

    res.json({
      success: true,
      data: {
        summary: summary.rows[0],
        by_category: byCategory.rows,
        by_month: byMonth.rows,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/reports/export/csv
const exportCSV = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;

    const conditions = ['user_id = $1'];
    const params = [userId];
    let pi = 2;
    if (startDate) { conditions.push(`date >= $${pi++}`); params.push(startDate); }
    if (endDate) { conditions.push(`date <= $${pi++}`); params.push(endDate); }

    const result = await pool.query(
      `SELECT date, type, amount, category, description, source, ml_confidence, notes
       FROM transactions WHERE ${conditions.join(' AND ')}
       ORDER BY date DESC`,
      params
    );

    const headers = ['Date', 'Type', 'Amount', 'Category', 'Description', 'Source', 'Confidence', 'Notes'];
    const rows = result.rows.map((r) =>
      [r.date, r.type, r.amount, r.category, `"${r.description}"`, r.source, r.ml_confidence || '', `"${r.notes || ''}"`].join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="financeai-export-${Date.now()}.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
};

module.exports = { getSummary, exportCSV };
