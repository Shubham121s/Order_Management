const Order = require('../src/models/order.model');
const orderService = require('../src/services/order.service');

jest.mock('../src/models/order.model');

describe('order.service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('calculateTotal computes sum accurately including decimals', () => {
    const items = [
      { product: 'Book', quantity: 2, price: 19.99 },
      { product: 'Pen', quantity: 3, price: 2.5 },
    ];
    expect(orderService.calculateTotal(items)).toBe(47.48);
  });

  test('createOrder returns existing order for duplicate idempotencyKey', async () => {
    const existingOrder = { _id: '123', status: 'pending', totalAmount: 100 };
    Order.findOne.mockResolvedValue(existingOrder);

    const result = await orderService.createOrder(
      { customer: { name: 'A', email: 'a@b.com' }, items: [{ product: 'X', quantity: 1, price: 100 }] },
      'idem-123'
    );

    expect(result.isDuplicate).toBe(true);
    expect(result.order).toEqual(existingOrder);
    expect(Order.create).not.toHaveBeenCalled();
  });

  test('updateOrder rejects invalid status transition', async () => {
    const mockOrder = {
      _id: '123',
      status: 'pending',
      save: jest.fn(),
    };
    Order.findById.mockResolvedValue(mockOrder);

    await expect(orderService.updateOrder('123', { status: 'shipped' })).rejects.toThrow(
      "Invalid status transition from 'pending' to 'shipped'"
    );
  });

  test('cancelOrder marks pending order as cancelled', async () => {
    const mockOrder = {
      _id: '123',
      status: 'pending',
      save: jest.fn().mockResolvedValue({ _id: '123', status: 'cancelled' }),
    };
    Order.findById.mockResolvedValue(mockOrder);

    const result = await orderService.cancelOrder('123');
    expect(result.status).toBe('cancelled');
    expect(mockOrder.save).toHaveBeenCalled();
  });
});