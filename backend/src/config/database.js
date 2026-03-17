// src/config/database.js
const { Pool } = require('pg');
const logger = require('./logger');

const isProduction = process.env.NODE_ENV === 'production';

const poolConfig = {
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
};

// Enable SSL for Supabase / production
if (isProduction || (process.env.DATABASE_URL && process.env.DATABASE_URL.includes('supabase'))) {
  poolConfig.ssl = { rejectUnauthorized: false };
}

const pool = new Pool(poolConfig);

pool.on('connect', () => {
  logger.info('PostgreSQL pool connected');
});

pool.on('error', (err) => {
  logger.error('PostgreSQL pool error:', err.message);
});

// Test connection
const testConnection = async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    logger.info(`Database connected: ${result.rows[0].now}`);
    client.release();
    return true;
  } catch (err) {
    logger.error('Database connection failed: ' + (err.message || err));
    return false;
  }
};

// Graceful shutdown
const closePool = async () => {
  await pool.end();
  logger.info('Database pool closed');
};

module.exports = { pool, testConnection, closePool };
