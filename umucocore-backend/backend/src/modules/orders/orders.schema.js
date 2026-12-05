import { z } from 'zod';

/** Trims and removes control characters (incl. line breaks) from single-line input. */
const line = (min, max) =>
  z
    .string()
    .transform((v) => v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(min).max(max));

/** Multi-line free text: keeps line breaks, drops other control characters. */
const note = z
  .string()
  .transform((v) => v.replace(/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f]+/g, '').trim())
  .pipe(z.string().max(500));

/**
 * Pre-order request. The current app sends `customer` (name + email) and a
 * delivery district/address. App versions released before the email flow send
 * `delivery.fullName` and `delivery.phone` instead; those are still accepted so
 * older installs keep working.
 */
export const createOrderSchema = z.object({
  body: z
    .object({
      customer: z
        .object({
          fullName: line(2, 100),
          email: z.string().trim().toLowerCase().email().max(254),
        })
        .optional(),
      lines: z
        .array(
          z.object({
            productId: z.string().min(1).max(100),
            quantity: z.number().int().min(1).max(99),
          }),
        )
        .min(1, 'Order must have at least one item')
        .max(50),
      delivery: z.object({
        district: line(2, 60).optional(),
        address: line(4, 300),
        // Legacy fields (older app versions)
        fullName: line(2, 100).optional(),
        phone: line(8, 30).optional(),
        city: line(2, 60).optional(),
      }),
      note: note.optional(),
      idempotencyKey: z
        .string()
        .regex(/^[A-Za-z0-9_-]{8,100}$/, 'Invalid idempotency key')
        .optional(),
      paymentMethod: z.enum(['cash_on_delivery', 'mtn_momo', 'airtel_money', 'card']).default('cash_on_delivery'),
    })
    .superRefine((b, ctx) => {
      if (!b.customer && !b.delivery.fullName) {
        ctx.addIssue({ code: 'custom', path: ['customer'], message: 'Customer name and email are required' });
      }
      if (!b.delivery.district && !b.delivery.city) {
        ctx.addIssue({ code: 'custom', path: ['delivery', 'district'], message: 'Delivery district is required' });
      }
    }),
});

export const updateStatusSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'confirmed', 'fulfilled', 'placed', 'preparing', 'shipped', 'delivered', 'cancelled']).optional(),
    paymentStatus: z.enum(['unpaid', 'pending', 'paid', 'failed']).optional(),
  }),
});
