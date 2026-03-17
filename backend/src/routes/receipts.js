// src/routes/receipts.js
const router = require('express').Router();
const multer = require('multer');
const { verifyToken } = require('../middleware/auth');
const ocrService = require('../services/ocrService');
const logger = require('../config/logger');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only image/PDF files are allowed'));
    }
  }
});

router.use(verifyToken);

// POST /api/receipts/scan
router.post('/scan', upload.single('receipt'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    let scannedData;
    try {
      scannedData = await ocrService.scanReceipt(req.file.buffer, req.file.mimetype);
    } catch (ocrErr) {
      if (ocrErr.status === 429 || ocrErr.status === 401) {
        return next(ocrErr);
      }
      logger.warn('OCR service error, using fallback:', ocrErr.message);
      // Fallback: return partial mock data so the UI still works
      scannedData = {
        merchant: null,
        amount: null,
        date: new Date().toISOString().split('T')[0],
        category: 'Other',
        confidence: 0,
        raw_text: '',
      };
    }

    res.json({ success: true, data: scannedData });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
