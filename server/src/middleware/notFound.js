// Runs when no route matched the request. It simply creates a 404 error
// and hands it to the central error handler.

import { AppError } from '../utils/AppError.js';

export function notFound(req, res, next) {
  next(new AppError('Route not found.', 404, 'NOT_FOUND'));
}
