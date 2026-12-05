import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../../config/env.js';
import { validate } from '../../middleware/validate.js';
import { authenticate } from '../../middleware/authenticate.js';
import {
  registerSchema,
  loginSchema,
  googleSchema,
  refreshSchema,
  changePasswordSchema,
} from './auth.schema.js';
import * as ctrl from './auth.controller.js';

const router = Router();

// Slows down password guessing: sign-in attempts are limited per IP on top of the global limit.
const signInLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many sign-in attempts. Please wait 15 minutes and try again.', error: 'RATE_LIMITED' },
});

// Public
router.post('/register', signInLimiter, validate(registerSchema), ctrl.register);
router.post('/login',    signInLimiter, validate(loginSchema),    ctrl.login);
router.post('/google',   signInLimiter, validate(googleSchema),   ctrl.googleSignIn);
router.post('/refresh',  validate(refreshSchema),  ctrl.refresh);
router.post('/logout',   ctrl.logout);

// Protected
router.get('/me',             authenticate, ctrl.me);
router.put('/change-password', authenticate, validate(changePasswordSchema), ctrl.changePassword);

export default router;
