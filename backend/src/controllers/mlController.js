// src/controllers/mlController.js
const axios = require('axios');
const { pool } = require('../config/database');
const logger = require('../config/logger');

const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

// GET /api/ml/forecast
const getForecast = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const days = parseInt(req.query.days) || 30;

    // Fetch last 90 days of daily expenses
    const result = await pool.query(
      `SELECT date::text AS date, SUM(amount) AS total
       FROM transactions
       WHERE user_id = $1 AND type = 'expense' AND date >= NOW() - INTERVAL '90 days'
       GROUP BY date ORDER BY date ASC`,
      [userId]
    );

    if (result.rows.length < 7) {
      return res.json({
        success: true,
        data: {
          message: 'Insufficient data for forecasting. Add at least 7 days of transactions.',
          daily_data: result.rows,
          predictions: [],
          predicted_total_expense: 0,
          trend_direction: 'neutral',
        },
      });
    }

    // Call Python ML microservice
    const mlResponse = await axios.post(
      `${ML_URL}/forecast`,
      { daily_data: result.rows, days },
      { timeout: 15000 }
    );

    res.json({ success: true, data: mlResponse.data });
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
      logger.warn('ML service unavailable');
      return res.status(503).json({
        success: false,
        message: 'ML forecasting service is currently unavailable.',
      });
    }
    next(err);
  }
};

// POST /api/ml/voice
const processVoice = async (req, res, next) => {
  try {
    const { transcript } = req.body;
    if (!transcript) {
      return res.status(400).json({ success: false, message: 'Transcript is required' });
    }

    const geminiService = require('../services/geminiService');
    const result = await geminiService.parseVoiceTransaction(transcript);

    if (!result) {
      return res.status(422).json({
        success: false,
        message: 'Could not extract transaction from voice input. Please try again.',
      });
    }

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

// POST /api/ml/receipt
const processReceipt = async (req, res, next) => {
  try {
    const { ocr_text } = req.body;
    if (!ocr_text) {
      return res.status(400).json({ success: false, message: 'OCR text is required' });
    }

    const geminiService = require('../services/geminiService');
    const result = await geminiService.parseReceiptText(ocr_text);

    if (!result) {
      return res.status(422).json({
        success: false,
        message: 'Could not parse receipt. Please enter manually.',
      });
    }

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

// POST /api/ml/categorize
const categorize = async (req, res, next) => {
  try {
    const { description } = req.body;
    if (!description || !description.trim()) {
      return res.status(400).json({ success: false, message: 'description is required' });
    }
    const geminiService = require('../services/geminiService');
    const result = await geminiService.categorizeTransaction(description.trim());
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

// GET /api/ml/health
const healthCheck = async (req, res, next) => {
  try {
    const response = await axios.get(`${ML_URL}/health`, { timeout: 5000 });
    res.json({ success: true, data: response.data });
  } catch (err) {
    res.json({ success: false, message: 'ML service offline' });
  }
};

module.exports = { getForecast, processVoice, processReceipt, categorize, healthCheck };
