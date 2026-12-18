// The ONE place where every error in the app ends up.
// Express recognises an error handler by its 4 parameters (err, req, res, next),
// so keep all four even though `next` is only used in one spot.
//
// Every error response has the same shape:
//   { "success": false, "error": { "code": "NOT_FOUND", "message": "Route not found." } }

export function errorHandler(err, req, res, next) {
  // If a response is already partly sent we cannot change it; let Express close it.
  if (res.headersSent) {
    return next(err);
  }

  // Safe defaults for unexpected errors: never leak internal details to the client.
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Something went wrong on our side. Please try again later.';

  if (err.isOperational) {
    // An error we threw on purpose using AppError
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
  } else if (err.type === 'entity.parse.failed') {
    // express.json() could not parse the body
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Request body contains invalid JSON.';
  } else if (err.type === 'entity.too.large') {
    // express.json() body exceeded the size limit
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request body is too large.';
  }

  req.errorCode = code;
  req.safeErrorMessage = message;

  if (req.requestId) {
    const error = { code, message, requestId: req.requestId };
    return res.status(statusCode).json({ success: false, error });
  }

  res.status(statusCode).json({ success: false, error: { code, message } });
}
