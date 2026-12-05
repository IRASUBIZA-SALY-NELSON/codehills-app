import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../../config/env.js';
import { authenticate, optionalAuth } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { createOrderSchema } from './orders.schema.js';
import * as ctrl from './orders.controller.js';

const router = Router();

// Guest checkout is allowed (optionalAuth); authenticated users get their orders saved
// Pre-order requests send emails, so they are limited per IP on top of the global limit.
const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 1000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many order requests. Please wait a few minutes and try again.', error: 'RATE_LIMITED' },
});

router.post('/', orderLimiter, optionalAuth, validate(createOrderSchema), ctrl.placeOrder);

// History requires auth
router.get('/',    authenticate, ctrl.listOrders);
router.get('/:id', authenticate, ctrl.getOrder);

export default router;
