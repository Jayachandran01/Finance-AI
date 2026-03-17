// src/routes/ml.js
const router = require('express').Router();
const { getForecast, processVoice, processReceipt, categorize, healthCheck } = require('../controllers/mlController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);
router.get('/forecast', getForecast);
router.post('/voice', processVoice);
router.post('/receipt', processReceipt);
router.post('/categorize', categorize);
router.get('/health', healthCheck);

module.exports = router;
