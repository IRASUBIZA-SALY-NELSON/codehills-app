import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import * as ctrl from './ai.controller.js';

const router = Router();

// AI calls cost money: signed-in users only, limited per user.
router.use(authenticate);
router.use(
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: env.NODE_ENV === 'test' ? 1000 : 30,
    keyGenerator: (req) => `ai:${req.user.id}`,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'You have used the AI assistant a lot in the last hour. Please try again later.', error: 'RATE_LIMITED' },
  }),
);

const oneLine = (max) => z.string().transform((v) => v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim()).pipe(z.string().max(max));
const businessInput = z.object({
  body: z.object({
    name: oneLine(100).default(''),
    category: oneLine(60).pipe(z.string().min(1)),
    description: z.string().max(1500).default(''),
    materials: z.array(oneLine(60)).max(20).default([]),
  }),
});

router.post('/business-plan', validate(businessInput), ctrl.businessPlan);
router.post('/business-model', validate(businessInput), ctrl.businessModel);
router.post('/business-description', validate(businessInput), ctrl.businessDescription);

export default router;
