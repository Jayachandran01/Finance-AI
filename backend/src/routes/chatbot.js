// src/routes/chatbot.js
const router = require('express').Router();
const { sendMessage } = require('../controllers/chatbotController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);
router.post('/message', sendMessage);

module.exports = router;
