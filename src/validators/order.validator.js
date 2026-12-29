const Joi = require('joi');

const itemSchema = Joi.object({
  product: Joi.string().trim().min(1).required(),
  quantity: Joi.number().integer().min(1).required(),
  price: Joi.number().min(0).required(),
});

const createOrderSchema = Joi.object({
  customer: Joi.object({
    name: Joi.string().trim().min(2).required(),
    email: Joi.string().email().required(),
  }).required(),
  items: Joi.array().items(itemSchema).min(1).required(),
});

const updateOrderSchema = Joi.object({
  customer: Joi.object({
    name: Joi.string().trim().min(2),
    email: Joi.string().email(),
  }),
  items: Joi.array().items(itemSchema).min(1),
  status: Joi.string().valid('pending', 'paid', 'shipped', 'cancelled'),
}).min(1);

module.exports = { createOrderSchema, updateOrderSchema };