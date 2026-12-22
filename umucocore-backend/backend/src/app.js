import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import routes from './routes/index.js';
import legalRoutes from './routes/legal.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet({
  // OAuth popups opened by expo-web-browser need to postMessage back to the
  // opener. The default 'same-origin' COOP policy blocks that.
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
}));

// Only known browser frontends may make cross-origin calls. Native clients do
// not send Origin and continue to authenticate with bearer tokens.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    if (!env.corsOrigins.includes(origin)) {
      return res.status(403).json({ success: false, message: 'Origin is not allowed', error: 'CORS_ORIGIN_DENIED' });
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.vary('Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization',
    );
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: '1mb' }));

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests', error: 'RATE_LIMITED' },
  }),
);

app.use('/api', routes);
app.use(legalRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
