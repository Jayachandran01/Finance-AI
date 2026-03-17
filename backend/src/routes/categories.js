// src/routes/categories.js
const router = require('express').Router();
const { getAll, getCategorySpending } = require('../controllers/categoryController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);
router.get('/', getAll);
router.get('/spending', getCategorySpending);

module.exports = router;
