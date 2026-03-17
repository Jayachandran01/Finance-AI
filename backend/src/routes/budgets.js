// src/routes/budgets.js
const router = require('express').Router();
const { getAll, create, update, remove, getOverview } = require('../controllers/budgetController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);
router.get('/', getAll);
router.get('/overview', getOverview);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;
