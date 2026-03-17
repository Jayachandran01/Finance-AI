// src/routes/reports.js
const router = require('express').Router();
const { getSummary, exportCSV } = require('../controllers/reportController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);
router.get('/summary', getSummary);
router.get('/export/csv', exportCSV);

module.exports = router;
