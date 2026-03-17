// src/routes/transactions.js
const router = require('express').Router();
const { getAll, create, update, remove, getSummary, getByCategory, getTrend, bulkCreate } = require('../controllers/transactionController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

router.get('/', getAll);
router.get('/summary', getSummary);
router.get('/by-category', getByCategory);
router.get('/trend', getTrend);
router.post('/bulk', bulkCreate);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;
