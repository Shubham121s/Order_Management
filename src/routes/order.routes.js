const express = require('express');
const controller = require('../controllers/order.controller');
const apiKeyAuth = require('../middleware/auth');
const writeLimiter = require('../middleware/rateLimit');

const router = express.Router();

// Read routes
router.get('/', controller.list);
router.get('/:id', controller.getById);

// Protected write routes
router.post('/', apiKeyAuth, writeLimiter, controller.create);
router.patch('/:id', apiKeyAuth, writeLimiter, controller.update);
router.post('/:id/cancel', apiKeyAuth, writeLimiter, controller.cancel);

module.exports = router;