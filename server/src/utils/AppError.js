// A custom error for problems we EXPECT (bad input, not found, too many requests...).
// Throwing an AppError lets the central error handler send a clean, safe message.
// Anything that is NOT an AppError is treated as an unexpected bug (500).

export class AppError extends Error {
  /**
   * @param {string} message    Human-readable message that is safe to show to the client
   * @param {number} statusCode HTTP status code, e.g. 400, 404, 429
   * @param {string} code       Short machine-readable code, e.g. "NOT_FOUND"
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true; // marks it as an expected, safe-to-show error
  }
}
