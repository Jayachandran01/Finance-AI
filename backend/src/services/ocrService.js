// src/services/ocrService.js
const logger = require('../config/logger');
const {
  GEMINI_MODEL,
  GEMINI_API_URL,
  callGemini,
  createGeminiError,
  parseReceiptText,
} = require('./geminiService');

const scanReceipt = async (buffer, mimetype) => {
  const today = new Date().toISOString().split('T')[0];

  try {
    const Tesseract = require('tesseract.js');
    const { data: { text } } = await Tesseract.recognize(buffer, 'eng', { logger: () => {} });
    if (text && text.trim().length > 20) {
      logger.info('OCR: Tesseract succeeded');
      const parsed = await parseReceiptText(text);
      if (parsed) {
        return parsed;
      }
    }
  } catch (err) {
    if (err.status === 429 || err.status === 401) {
      throw err;
    }
    logger.warn(`Tesseract not available or failed: ${err.message}`);
  }

  try {
    const mimeType = mimetype && mimetype.startsWith('image/') ? mimetype : 'image/jpeg';
    const base64 = buffer.toString('base64');
    const prompt = `Extract receipt data from this image.

Return only JSON in this format:
{
  "merchant": "string",
  "amount": number,
  "date": "YYYY-MM-DD",
  "description": "string",
  "category": "Food|Groceries|Transportation|Fuel|Rent|Utilities|Internet|Entertainment|Shopping|Health|Insurance|Education|Investments|Savings|Subscriptions|Travel|Gifts|Personal Care|Bills|Salary|Other",
  "confidence": 0.00
}`;

    const rawText = await callGemini(
      [
        { text: prompt },
        { inline_data: { mime_type: mimeType, data: base64 } },
      ],
      'scanReceiptImage',
      1
    );

    const cleaned = rawText.replace(/```json?\s*/gi, '').replace(/```\s*/g, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      if (parsed.amount) {
        parsed.amount = parseFloat(parsed.amount);
        parsed.date = parsed.date || today;
        logger.info(`OCR: Gemini Vision succeeded via ${GEMINI_MODEL} at ${GEMINI_API_URL}`);
        return parsed;
      }
    }
  } catch (err) {
    if (err.status === 429) {
      console.error('Gemini Vision OCR quota exceeded (429).');
      throw createGeminiError(429, 'Receipt OCR quota exceeded. Please try again later.', {
        code: 'GEMINI_OCR_QUOTA_EXCEEDED',
      });
    }

    if (err.status === 401) {
      console.error('Gemini Vision OCR rejected the API key (401).');
      throw createGeminiError(401, 'Receipt OCR API key is invalid or unauthorized.', {
        code: 'GEMINI_OCR_INVALID_API_KEY',
      });
    }

    logger.warn(`Gemini Vision OCR failed: ${err.message}`);
  }

  return {
    merchant: null,
    amount: null,
    date: today,
    description: 'Scanned receipt',
    category: 'Other',
    confidence: 0,
  };
};

module.exports = { scanReceipt };
