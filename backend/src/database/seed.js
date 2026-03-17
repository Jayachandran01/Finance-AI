// src/database/seed.js
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { pool, testConnection } = require('../config/database');
const bcrypt = require('bcryptjs');
const logger = require('../config/logger');

const INCOME_CATEGORIES = [
  'Salary', 'Freelance', 'Investments', 'Business', 'Interest', 'Bonus'
];

const EXPENSE_CATEGORIES = [
  'Food', 'Groceries', 'Transportation', 'Rent', 'Utilities', 'Shopping',
  'Health', 'Entertainment', 'Insurance', 'Travel', 'Subscriptions',
  'Personal Care', 'Bills', 'Gifts', 'Other'
];

const ALLOWED_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

const CATEGORY_COLORS = {
  // Income
  'Salary': '#22c55e', 'Freelance': '#3b82f6', 'Investments': '#14b8a6',
  'Business': '#6366f1', 'Interest': '#f59e0b', 'Bonus': '#ec4899',
  // Expense
  'Food': '#f97316', 'Groceries': '#22c55e', 'Transportation': '#3b82f6',
  'Rent': '#ef4444', 'Utilities': '#8b5cf6', 'Shopping': '#f43f5e',
  'Health': '#10b981', 'Entertainment': '#ec4899', 'Insurance': '#6366f1',
  'Travel': '#0ea5e9', 'Subscriptions': '#a855f7', 'Personal Care': '#e879f9',
  'Bills': '#94a3b8', 'Gifts': '#fb7185', 'Other': '#64748b'
};

const seed = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 12);
    const adminResult = await client.query(`
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password
      RETURNING id
    `, ['Admin User', 'admin@financeai.com', hashedPassword, 'admin']);

    const adminId = adminResult.rows[0].id;
    logger.info(`Admin user ready: admin@financeai.com / admin123`);

    // Create demo user
    const demoPassword = await bcrypt.hash('demo123', 12);
    const demoResult = await client.query(`
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password
      RETURNING id
    `, ['Demo User', 'demo@financeai.com', demoPassword, 'user']);

    const demoId = demoResult.rows[0].id;
    logger.info(`Demo user ready: demo@financeai.com / demo123`);

    // Seed categories for both users
    for (const userId of [adminId, demoId]) {
      for (const cat of ALLOWED_CATEGORIES) {
        const type = INCOME_CATEGORIES.includes(cat) ? 'income' : 'expense';
        await client.query(`
          INSERT INTO categories (user_id, name, type, color, is_default)
          VALUES ($1, $2, $3, $4, true)
          ON CONFLICT DO NOTHING
        `, [userId, cat, type, CATEGORY_COLORS[cat] || '#6366f1']);
      }
    }
    logger.info('Categories seeded');

    // Seed financial profile
    for (const userId of [adminId, demoId]) {
      await client.query(`
        INSERT INTO financial_profiles (user_id, monthly_income, savings_target_pct)
        VALUES ($1, 50000, 20)
        ON CONFLICT (user_id) DO NOTHING
      `, [userId]);
    }

    // Seed sample transactions for demo user (last 3 months)
    const sampleTransactions = [
      { type: 'income', amount: 50000, desc: 'Monthly Salary', cat: 'Salary', daysAgo: 1 },
      { type: 'expense', amount: 15000, desc: 'Rent payment', cat: 'Rent', daysAgo: 2 },
      { type: 'expense', amount: 3200, desc: 'Grocery shopping at Big Bazaar', cat: 'Groceries', daysAgo: 3 },
      { type: 'expense', amount: 850, desc: 'Swiggy food order', cat: 'Food', daysAgo: 4 },
      { type: 'expense', amount: 1200, desc: 'Electricity bill', cat: 'Utilities', daysAgo: 5 },
      { type: 'expense', amount: 799, desc: 'Netflix subscription', cat: 'Subscriptions', daysAgo: 7 },
      { type: 'expense', amount: 2500, desc: 'Uber rides this week', cat: 'Transportation', daysAgo: 8 },
      { type: 'expense', amount: 4500, desc: 'Flight tickets to Goa', cat: 'Travel', daysAgo: 10 },
      { type: 'expense', amount: 1500, desc: 'Doctor consultation', cat: 'Health', daysAgo: 12 },
      { type: 'income', amount: 50000, desc: 'Monthly Salary', cat: 'Salary', daysAgo: 31 },
      { type: 'expense', amount: 15000, desc: 'Rent payment', cat: 'Rent', daysAgo: 32 },
      { type: 'expense', amount: 6000, desc: 'Amazon shopping', cat: 'Shopping', daysAgo: 35 },
      { type: 'expense', amount: 2800, desc: 'Grocery shopping', cat: 'Groceries', daysAgo: 38 },
      { type: 'expense', amount: 500, desc: 'Reliance Jio recharge', cat: 'Internet', daysAgo: 40 },
      { type: 'expense', amount: 3000, desc: 'Fuel for car', cat: 'Fuel', daysAgo: 42 },
      { type: 'income', amount: 50000, desc: 'Monthly Salary', cat: 'Salary', daysAgo: 61 },
      { type: 'expense', amount: 15000, desc: 'Rent payment', cat: 'Rent', daysAgo: 62 },
      { type: 'expense', amount: 12000, desc: 'LIC insurance premium', cat: 'Insurance', daysAgo: 65 },
      { type: 'expense', amount: 5000, desc: 'Online course - React JS', cat: 'Education', daysAgo: 68 },
      { type: 'expense', amount: 2000, desc: 'Birthday gift for friend', cat: 'Gifts', daysAgo: 70 },
      { type: 'expense', amount: 1800, desc: 'Salon and spa', cat: 'Personal Care', daysAgo: 72 },
      { type: 'expense', amount: 3500, desc: 'SIP investment', cat: 'Investments', daysAgo: 75 },
    ];

    for (const t of sampleTransactions) {
      const date = new Date();
      date.setDate(date.getDate() - t.daysAgo);
      const dateStr = date.toISOString().split('T')[0];
      await client.query(`
        INSERT INTO transactions (user_id, type, amount, description, category, date, source, ml_confidence)
        VALUES ($1, $2, $3, $4, $5, $6, 'manual', 0.95)
      `, [demoId, t.type, t.amount, t.desc, t.cat, dateStr]);
    }
    logger.info('Sample transactions seeded');

    // Seed budgets for demo user
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

    const budgets = [
      { category: 'Groceries', amount: 5000 },
      { category: 'Food', amount: 3000 },
      { category: 'Transportation', amount: 3000 },
      { category: 'Entertainment', amount: 2000 },
      { category: 'Shopping', amount: 8000 },
    ];

    for (const b of budgets) {
      await client.query(`
        INSERT INTO budgets (user_id, category, amount, period, start_date, end_date)
        VALUES ($1, $2, $3, 'monthly', $4, $5)
        ON CONFLICT DO NOTHING
      `, [demoId, b.category, b.amount, startOfMonth, endOfMonth]);
    }
    logger.info('Budgets seeded');

    // Seed savings goal
    const sixMonthsLater = new Date();
    sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);
    await client.query(`
      INSERT INTO savings_goals (user_id, name, target_amount, current_amount, deadline, color, icon)
      VALUES ($1, 'New Laptop', 80000, 15000, $2, '#6366f1', 'laptop')
      ON CONFLICT DO NOTHING
    `, [demoId, sixMonthsLater.toISOString().split('T')[0]]);
    logger.info('Savings goals seeded');

    await client.query('COMMIT');
    logger.info('🎉 Database seeded successfully!');
    logger.info('');
    logger.info('📧 Login credentials:');
    logger.info('   Admin: admin@financeai.com / admin123');
    logger.info('   Demo:  demo@financeai.com  / demo123');

  } catch (err) {
    await client.query('ROLLBACK');
    logger.error('Seeding failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
};

testConnection().then(() => seed()).catch((err) => {
  logger.error(err);
  process.exit(1);
});
