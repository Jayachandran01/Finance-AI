// src/routes/savings.js
const router = require('express').Router();
const { getAll, create, update, remove, contribute } = require('../controllers/savingsController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);
router.get('/', getAll);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);
router.post('/:id/contribute', contribute);

module.exports = router;
