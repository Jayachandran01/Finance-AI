// src/routes/admin.js
const router = require('express').Router();
const { resetData, getStats } = require('../controllers/adminController');
const { verifyToken, requireAdmin } = require('../middleware/auth');

router.use(verifyToken, requireAdmin);
router.post('/reset', resetData);
router.get('/stats', getStats);

module.exports = router;
