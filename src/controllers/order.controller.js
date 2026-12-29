const orderService = require('../services/order.service');
const { createOrderSchema, updateOrderSchema } = require('../validators/order.validator');

const create = async (req, res, next) => {
  try {
    const { error, value } = createOrderSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({ error: error.details.map((d) => d.message) });
    }

    const idempotencyKey = req.header('idempotency-key');
    const { order, isDuplicate } = await orderService.createOrder(value, idempotencyKey);

    res.status(isDuplicate ? 200 : 201).json(order);
  } catch (err) {
    next(err);
  }
};

const list = async (req, res, next) => {
  try {
    const orders = await orderService.listOrders(req.query.status);
    res.json(orders);
  } catch (err) {
    next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const { error, value } = updateOrderSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({ error: error.details.map((d) => d.message) });
    }

    const order = await orderService.updateOrder(req.params.id, value);
    res.json(order);
  } catch (err) {
    next(err);
  }
};

const cancel = async (req, res, next) => {
  try {
    const order = await orderService.cancelOrder(req.params.id);
    res.json(order);
  } catch (err) {
    next(err);
  }
};

module.exports = { create, list, getById, update, cancel };