import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, optionalAuth } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { createOrderSchema } from './orders.schema.js';
import * as ctrl from './orders.controller.js';

const router = Router();

const preOrderRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many pre-order requests. Try again later.', error: 'PREORDER_RATE_LIMITED' },
});

// Guest checkout is allowed (optionalAuth); authenticated users get their orders saved
router.post('/', preOrderRateLimit, optionalAuth, validate(createOrderSchema), ctrl.placeOrder);

// History requires auth
router.get('/',    authenticate, ctrl.listOrders);
router.get('/:id', authenticate, ctrl.getOrder);

export default router;
