import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import rateLimit from 'express-rate-limit';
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

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Try again later.', error: 'AUTH_RATE_LIMITED' },
});

const refreshRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many token refresh attempts. Try again later.', error: 'REFRESH_RATE_LIMITED' },
});

// Public
router.post('/register', authRateLimit, validate(registerSchema), ctrl.register);
router.post('/login',    authRateLimit, validate(loginSchema),    ctrl.login);
router.post('/google',   authRateLimit, validate(googleSchema),   ctrl.googleSignIn);
router.post('/refresh',  refreshRateLimit, validate(refreshSchema), ctrl.refresh);
router.post('/logout',   ctrl.logout);

// Protected
router.get('/me',             authenticate, ctrl.me);
router.put('/change-password', authenticate, validate(changePasswordSchema), ctrl.changePassword);

export default router;
