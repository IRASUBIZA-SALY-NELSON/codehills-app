import { AppError } from '../utils/errors.js';

/**
 * validate(schema) — accepts either:
 *   - A Zod schema with shape keys { body, query, params } (e.g. z.object({ body: ... }))
 *   - A plain object { body: ZodSchema, query: ZodSchema, params: ZodSchema }
 *
 * Parsed values replace the originals on req.
 */
export const validate = (schemas) => (req, _res, next) => {
  // Zod effects (for example .superRefine()) wrap an object and no longer
  // expose `.shape`; validate the complete request payload in that case.
  if (typeof schemas?.safeParse === 'function' && !schemas.shape) {
    const r = schemas.safeParse({ params: req.params, query: req.query, body: req.body });
    if (!r.success) {
      const details = r.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new AppError(422, 'VALIDATION_ERROR', 'Validation failed', details));
    }
    req.params = r.data.params ?? req.params;
    Object.defineProperty(req, 'query', { value: r.data.query ?? req.query, writable: true, configurable: true });
    req.body = r.data.body ?? req.body;
    return next();
  }
  // Support both z.object({ body, query, params }) and plain { body, query, params }
  const parts = schemas?.shape ?? schemas;
  for (const key of ['params', 'query', 'body']) {
    if (!parts[key]) continue;
    const r = parts[key].safeParse(req[key]);
    if (!r.success) {
      const details = r.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new AppError(422, 'VALIDATION_ERROR', 'Validation failed', details));
    }
    if (key === 'query') {
      Object.defineProperty(req, 'query', { value: r.data, writable: true, configurable: true });
    } else {
      req[key] = r.data;
    }
  }
  next();
};
