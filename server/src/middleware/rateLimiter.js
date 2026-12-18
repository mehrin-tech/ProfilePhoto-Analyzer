// Rate limiting: each IP address can only make a limited number of requests
// in a time window. This protects the API (and later, our Gemini quota) from abuse.

import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const apiLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  limit: env.rateLimit.max,
  standardHeaders: true, // sends RateLimit-* headers so clients know their limit
  legacyHeaders: false, // turns off the old X-RateLimit-* headers
  // When the limit is hit, pass an AppError to our central error handler
  // so the response has the same JSON shape as every other error.
  handler: (req, res, next) => {
    next(new AppError('Too many requests. Please try again later.', 429, 'RATE_LIMITED'));
  },
});
