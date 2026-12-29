const Order = require('../models/order.model');

const ALLOWED_TRANSITIONS = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: [],
  cancelled: [],
};

const calculateTotal = (items) => {
  const sum = items.reduce((acc, item) => acc + item.quantity * item.price, 0);
  return Math.round(sum * 100) / 100;
};

const createOrder = async (data, idempotencyKey) => {
  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey });
    if (existing) {
      return { order: existing, isDuplicate: true };
    }
  }

  const totalAmount = calculateTotal(data.items);
  const order = await Order.create({
    customer: data.customer,
    items: data.items,
    totalAmount,
    idempotencyKey: idempotencyKey || undefined,
  });

  return { order, isDuplicate: false };
};

const getOrderById = async (id) => {
  return Order.findById(id);
};

const listOrders = async (status) => {
  const filter = status ? { status } : {};
  return Order.find(filter).sort({ createdAt: -1 });
};

const updateOrder = async (id, updates) => {
  const order = await Order.findById(id);
  if (!order) {
    const err = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }

  if (order.status === 'cancelled' || order.status === 'shipped') {
    const err = new Error(`Cannot modify an order in '${order.status}' status`);
    err.statusCode = 409;
    throw err;
  }

  if (updates.status && updates.status !== order.status) {
    const allowed = ALLOWED_TRANSITIONS[order.status] || [];
    if (!allowed.includes(updates.status)) {
      const err = new Error(`Invalid status transition from '${order.status}' to '${updates.status}'`);
      err.statusCode = 400;
      throw err;
    }
    order.status = updates.status;
  }

  if (updates.customer) {
    order.customer = { ...order.customer.toObject(), ...updates.customer };
  }

  if (updates.items) {
    order.items = updates.items;
    order.totalAmount = calculateTotal(updates.items);
  }

  return order.save();
};

const cancelOrder = async (id) => {
  return updateOrder(id, { status: 'cancelled' });
};

module.exports = {
  calculateTotal,
  createOrder,
  getOrderById,
  listOrders,
  updateOrder,
  cancelOrder,
};