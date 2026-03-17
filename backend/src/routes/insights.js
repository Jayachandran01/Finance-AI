// src/routes/insights.js
const router = require('express').Router();
const { getAll, markRead, markAllRead, getUnreadCount } = require('../controllers/insightController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);
router.get('/', getAll);
router.get('/unread-count', getUnreadCount);
router.put('/read-all', markAllRead);
router.put('/:id/read', markRead);

module.exports = router;
