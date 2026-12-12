import { z } from 'zod';

export const createOrderSchema = z.object({
  body: z.object({
    lines: z
      .array(
        z.object({
          productId: z.string().min(1),
          quantity: z.number().int().min(1).max(99),
        }),
      )
      .min(1, 'Order must have at least one item'),
    delivery: z.object({
      fullName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(254).optional(),
      // Kept optional for clients released before email pre-orders.
      phone: z.string().trim().min(8).max(32).optional(),
      address: z.string().trim().min(4).max(300),
      city: z.string().trim().min(2).max(100),
      note: z.string().trim().max(1000).optional(),
    }),
    paymentMethod: z
      .enum(['cash_on_delivery', 'mtn_momo', 'airtel_money', 'card'])
      .default('cash_on_delivery'),
    idempotencyKey: z.string().trim().min(12).max(160).optional(),
  }),
}).superRefine((value, ctx) => {
  if (!value.body.delivery.email && !value.body.delivery.phone) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['body', 'delivery', 'email'], message: 'Email is required for pre-orders' });
  }
});

export const updateStatusSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'confirmed', 'fulfilled', 'placed', 'preparing', 'shipped', 'delivered', 'cancelled']).optional(),
    paymentStatus: z.enum(['unpaid', 'pending', 'paid', 'failed']).optional(),
  }),
});
