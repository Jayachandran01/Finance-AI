// src/database/migrate.js
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { pool, testConnection } = require('../config/database');
const logger = require('../config/logger');

const createTables = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // ─── USERS ────────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
        avatar_url TEXT,
        currency VARCHAR(10) DEFAULT 'INR',
        timezone VARCHAR(50) DEFAULT 'Asia/Kolkata',
        email_notifications BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    logger.info('✅ Users table ready');

    // ─── CATEGORIES ───────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        type VARCHAR(10) DEFAULT 'expense' CHECK (type IN ('income', 'expense', 'both')),
        color VARCHAR(20) DEFAULT '#6366f1',
        icon VARCHAR(50) DEFAULT 'tag',
        is_default BOOLEAN DEFAULT false,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    logger.info('✅ Categories table ready');

    // ─── TRANSACTIONS ─────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(10) NOT NULL CHECK (type IN ('income','expense')),
        amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
        description TEXT NOT NULL,
        category VARCHAR(100) DEFAULT 'Other',
        date DATE NOT NULL DEFAULT CURRENT_DATE,
        ml_confidence NUMERIC(4,2),
        source VARCHAR(30) DEFAULT 'manual' CHECK (source IN ('manual','voice','receipt','import','ai')),
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions(user_id, date DESC);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_transactions_user_category ON transactions(user_id, category);`);
    logger.info('✅ Transactions table ready (with indexes)');

    // ─── BUDGETS ──────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS budgets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        category VARCHAR(100) NOT NULL,
        amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
        period VARCHAR(20) DEFAULT 'monthly' CHECK (period IN ('weekly','monthly','yearly')),
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        alert_threshold INTEGER DEFAULT 80 CHECK (alert_threshold BETWEEN 1 AND 100),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    logger.info('✅ Budgets table ready');

    // ─── BUDGET HISTORY ───────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS budget_history (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        budget_id UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        period_start DATE NOT NULL,
        period_end DATE NOT NULL,
        budgeted_amount NUMERIC(12,2) NOT NULL,
        actual_amount NUMERIC(12,2) DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    logger.info('✅ Budget History table ready');

    // ─── FINANCIAL PROFILE ────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS financial_profiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        monthly_income NUMERIC(12,2) DEFAULT 0,
        savings_target_pct INTEGER DEFAULT 20,
        risk_profile VARCHAR(20) DEFAULT 'moderate' CHECK (risk_profile IN ('conservative','moderate','aggressive')),
        financial_goals TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    logger.info('✅ Financial Profiles table ready');

    // ─── SAVINGS GOALS ────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS savings_goals (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        target_amount NUMERIC(12,2) NOT NULL CHECK (target_amount > 0),
        current_amount NUMERIC(12,2) DEFAULT 0,
        deadline DATE,
        color VARCHAR(20) DEFAULT '#6366f1',
        icon VARCHAR(50) DEFAULT 'target',
        is_completed BOOLEAN DEFAULT false,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    logger.info('✅ Savings Goals table ready');

    // ─── NOTIFICATIONS ────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT false,
        severity VARCHAR(20) DEFAULT 'info' CHECK (severity IN ('info','warning','alert','success')),
        metadata JSONB,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    logger.info('✅ Notifications table ready');

    await client.query('COMMIT');
    logger.info('🎉 All tables created successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error('Migration failed:', err.message);
    throw err;
  } finally {
    client.release();
  }
};

const runMigration = async () => {
  logger.info('Starting database migration...');
  const connected = await testConnection();
  if (!connected) {
    logger.error('Cannot connect to database. Check DATABASE_URL in .env');
    process.exit(1);
  }
  await createTables();
  await pool.end();
  logger.info('Migration complete ✅');
};

runMigration().catch((err) => {
  logger.error(err);
  process.exit(1);
});
