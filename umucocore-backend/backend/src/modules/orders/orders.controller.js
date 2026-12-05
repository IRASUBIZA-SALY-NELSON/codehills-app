import { prisma } from '../../config/database.js';
import { asyncHandler, ok, created } from '../../utils/http.js';
import { notFound } from '../../utils/errors.js';
import { createOrder, formatOrder } from './orders.service.js';

/** The Idempotency-Key header, only when it has the same safe format as the body field. */
function headerKey(req) {
  const v = req.get('Idempotency-Key');
  return v && /^[A-Za-z0-9_-]{8,100}$/.test(v) ? v : undefined;
}

export const placeOrder = asyncHandler(async (req, res) => {
  const { order, duplicate } = await createOrder({
    userId: req.user?.id ?? null,
    customer: req.body.customer,
    lines: req.body.lines,
    delivery: req.body.delivery,
    note: req.body.note,
    idempotencyKey: req.body.idempotencyKey ?? headerKey(req),
    paymentMethod: req.body.paymentMethod,
  });
  if (duplicate) return ok(res, order, 'Pre-order request already received');
  created(res, order, 'Pre-order request received');
});

export const listOrders = asyncHandler(async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user.id },
    include: { lines: true },
    orderBy: { createdAt: 'desc' },
  });
  ok(res, { items: orders.map(formatOrder), total: orders.length });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    include: { lines: true },
  });
  if (!order) throw notFound('Order not found');
  ok(res, formatOrder(order));
});
