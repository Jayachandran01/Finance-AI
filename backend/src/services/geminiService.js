// src/services/geminiService.js
const axios = require('axios');
const logger = require('../config/logger');

const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1/models/${GEMINI_MODEL}:generateContent`;

const ALLOWED_CATEGORIES = [
  'Food', 'Groceries', 'Transportation', 'Fuel', 'Rent', 'Utilities',
  'Internet', 'Entertainment', 'Shopping', 'Health', 'Insurance',
  'Education', 'Investments', 'Savings', 'Subscriptions', 'Travel',
  'Gifts', 'Personal Care', 'Bills', 'Salary', 'Other'
];

const categoryCache = new Map();
const CACHE_TTL = 1000 * 60 * 60;

const createGeminiError = (status, message, details) => {
  const error = new Error(message);
  error.status = status;
  error.code = details?.code;
  error.details = details;
  error.expose = true;
  return error;
};

const getGeminiApiKey = () => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw createGeminiError(500, 'GEMINI_API_KEY is not configured on the server.', {
      code: 'GEMINI_API_KEY_MISSING',
    });
  }

  return apiKey;
};

const handleGeminiHttpError = (err, contextLabel) => {
  const status = err.response?.status;
  const apiMessage =
    err.response?.data?.error?.message ||
    err.response?.data?.error?.status ||
    err.message;

  if (status === 429) {
    console.error(`[Gemini:${contextLabel}] Quota exceeded (429): ${apiMessage}`);
    return createGeminiError(
      429,
      'Gemini quota exceeded. Please try again later.',
      { code: 'GEMINI_QUOTA_EXCEEDED', apiMessage }
    );
  }

  if (status === 401) {
    console.error(`[Gemini:${contextLabel}] Invalid API key (401): ${apiMessage}`);
    return createGeminiError(
      401,
      'Gemini API key is invalid or unauthorized.',
      { code: 'GEMINI_INVALID_API_KEY', apiMessage }
    );
  }

  logger.error(
    `Gemini API error during ${contextLabel}: status=${status || 'unknown'} message=${apiMessage}`
  );

  return createGeminiError(
    status || 502,
    'Gemini request failed.',
    { code: 'GEMINI_REQUEST_FAILED', apiMessage }
  );
};

const extractCandidateText = (responseData) =>
  responseData?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text)
    .filter(Boolean)
    .join('\n')
    .trim() || '';

const callGemini = async (parts, contextLabel, retries = 1) => {
  const apiKey = getGeminiApiKey();

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await axios.post(
        GEMINI_API_URL,
        {
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 512,
          },
        },
        {
          timeout: 15000,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
        }
      );

      return extractCandidateText(response.data);
    } catch (err) {
      const status = err.response?.status;

      if (status === 429 && attempt < retries) {
        logger.warn(`Gemini quota hit during ${contextLabel}. Retrying request.`);
        await new Promise((resolve) => setTimeout(resolve, 2000));
        continue;
      }

      if (!status && attempt < retries) {
        logger.warn(`Gemini network error during ${contextLabel}. Retrying request.`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
        continue;
      }

      throw handleGeminiHttpError(err, contextLabel);
    }
  }

  throw createGeminiError(502, 'Gemini request failed after retry.', {
    code: 'GEMINI_REQUEST_FAILED',
  });
};

const parseJSON = (text) => {
  try {
    const cleaned = text.replace(/```json?\s*/gi, '').replace(/```\s*/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
};

const KEYWORD_MAP = {
  swiggy: 'Food', zomato: 'Food', pizza: 'Food', restaurant: 'Food', cafe: 'Food',
  grocery: 'Groceries', bigbazaar: 'Groceries', dmart: 'Groceries', vegetable: 'Groceries',
  uber: 'Transportation', ola: 'Transportation', metro: 'Transportation', bus: 'Transportation',
  petrol: 'Fuel', diesel: 'Fuel', fuel: 'Fuel', bpcl: 'Fuel', hpcl: 'Fuel',
  rent: 'Rent', landlord: 'Rent',
  electricity: 'Utilities', 'water bill': 'Utilities', gas: 'Utilities',
  jio: 'Internet', airtel: 'Internet', broadband: 'Internet', wifi: 'Internet',
  netflix: 'Subscriptions', spotify: 'Subscriptions', 'amazon prime': 'Subscriptions', hotstar: 'Subscriptions',
  movie: 'Entertainment', cinema: 'Entertainment', gaming: 'Entertainment',
  amazon: 'Shopping', flipkart: 'Shopping', myntra: 'Shopping',
  doctor: 'Health', hospital: 'Health', pharmacy: 'Health', medicine: 'Health',
  insurance: 'Insurance', lic: 'Insurance',
  school: 'Education', college: 'Education', course: 'Education', tuition: 'Education',
  'mutual fund': 'Investments', sip: 'Investments', stocks: 'Investments', share: 'Investments',
  salary: 'Salary', stipend: 'Salary', income: 'Salary',
  flight: 'Travel', hotel: 'Travel', holiday: 'Travel', trip: 'Travel',
  gift: 'Gifts', birthday: 'Gifts',
  salon: 'Personal Care', spa: 'Personal Care', haircut: 'Personal Care',
  bill: 'Bills', emi: 'Bills', loan: 'Bills',
};

const keywordFallback = (description) => {
  const lower = description.toLowerCase();
  for (const [keyword, category] of Object.entries(KEYWORD_MAP)) {
    if (lower.includes(keyword)) {
      return { category, confidence: 0.65 };
    }
  }
  return { category: 'Other', confidence: 0.5 };
};

const categorizeTransaction = async (description) => {
  const cacheKey = description.toLowerCase().trim();
  const cached = categoryCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.result;
  }

  const prompt = `You are a financial transaction classifier.

Classify the following transaction description into ONE of the allowed categories below.

Allowed Categories:
${ALLOWED_CATEGORIES.join('\n')}

Rules:
- Choose ONLY from the list above.
- Do NOT create new categories.
- If unsure, return "Other".
- If the transaction clearly belongs to multiple categories, choose the most financially dominant one.
- Return ONLY valid JSON in this exact format:

{
  "category": "CategoryName",
  "confidence": 0.00
}

Transaction description:
"${description}"`;

  const text = await callGemini([{ text: prompt }], 'categorizeTransaction', 1);
  const parsed = parseJSON(text);

  if (!parsed || !parsed.category) {
    return keywordFallback(description);
  }

  if (!ALLOWED_CATEGORIES.includes(parsed.category)) {
    parsed.category = 'Other';
    parsed.confidence = 0.5;
  }

  const result = {
    category: parsed.category,
    confidence: parseFloat(parsed.confidence) || 0.8,
  };

  categoryCache.set(cacheKey, { result, timestamp: Date.now() });
  return result;
};

const parseVoiceTransaction = async (transcript) => {
  const today = new Date().toISOString().split('T')[0];
  const prompt = `You are a financial transaction extraction engine.

Extract structured transaction data from the spoken sentence below.

Allowed Categories:
${ALLOWED_CATEGORIES.join('\n')}

Rules:
- Extract only if information is clearly present.
- If date is missing, use today's date: ${today}
- If category cannot be confidently determined, return "Other".
- Choose ONLY from the allowed categories.
- If transaction type is not clear, infer logically (income or expense).
- Do NOT create new categories.
- Return ONLY valid JSON in the exact format below.
- Do NOT add explanations.

Required JSON format:
{
  "type": "income | expense",
  "amount": number,
  "description": "string",
  "date": "YYYY-MM-DD",
  "category": "CategoryName",
  "confidence": 0.00
}

Spoken sentence:
"${transcript}"`;

  const text = await callGemini([{ text: prompt }], 'parseVoiceTransaction', 1);
  const parsed = parseJSON(text);

  if (!parsed || !parsed.amount || !parsed.type) {
    return null;
  }

  if (!['income', 'expense'].includes(parsed.type)) {
    parsed.type = 'expense';
  }
  if (!ALLOWED_CATEGORIES.includes(parsed.category)) {
    parsed.category = 'Other';
  }
  if (!parsed.date) {
    parsed.date = today;
  }

  parsed.amount = parseFloat(parsed.amount);
  parsed.confidence = parseFloat(parsed.confidence) || 0.8;
  return parsed;
};

const parseReceiptText = async (ocrText) => {
  const today = new Date().toISOString().split('T')[0];
  const prompt = `You are a financial receipt parsing engine.

Extract structured transaction information from the OCR text below.

Allowed Categories:
${ALLOWED_CATEGORIES.join('\n')}

Rules:
- Extract merchant name from receipt header.
- Extract total amount (prefer value near "Total", "Grand Total", "Amount Due").
- Extract transaction date if present, otherwise use ${today}.
- Choose ONLY from allowed categories.
- If uncertain, return "Other".
- Return ONLY valid JSON.
- Do NOT include explanations.

Required JSON format:
{
  "merchant": "string",
  "amount": number,
  "date": "YYYY-MM-DD",
  "description": "string",
  "category": "CategoryName",
  "confidence": 0.00
}

OCR Text:
"""
${ocrText}
"""`;

  const text = await callGemini([{ text: prompt }], 'parseReceiptText', 1);
  const parsed = parseJSON(text);

  if (!parsed || !parsed.amount) {
    return null;
  }

  if (!ALLOWED_CATEGORIES.includes(parsed.category)) {
    parsed.category = 'Other';
  }
  if (!parsed.date) {
    parsed.date = today;
  }

  parsed.amount = parseFloat(parsed.amount);
  parsed.confidence = parseFloat(parsed.confidence) || 0.8;
  return parsed;
};

const chatbotResponse = async (question, financialData) => {
  const prompt = `You are an AI financial assistant for a fintech platform.

You must answer clearly, professionally, and concisely.

Important Rules:
- NEVER invent financial numbers.
- Use ONLY the structured financial data provided below.
- If data is missing or zero, politely inform the user.
- Do NOT hallucinate.
- Use markdown formatting: **bold** numbers, bullet points for lists.
- Keep tone professional but friendly.
- If user asks about savings goals, calculate: months_required = goal_amount / average_monthly_savings
- If average savings is 0, inform user that savings data is insufficient.
- Keep response under 250 words.

User Question:
"${question}"

User Financial Data (JSON):
${JSON.stringify(financialData, null, 2)}

Answer using the data above. Use markdown formatting.`;

  const response = await callGemini([{ text: prompt }], 'chatbotResponse', 1);
  return response || 'I apologize, I could not generate a response. Please try again.';
};

module.exports = {
  GEMINI_MODEL,
  GEMINI_API_URL,
  callGemini,
  createGeminiError,
  categorizeTransaction,
  parseVoiceTransaction,
  parseReceiptText,
  chatbotResponse,
};
