import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';

export function requestContext(req, res, next) {
  req.requestId = randomUUID();
  req.analysisStage = 'request_received';
  res.setHeader('X-Request-ID', req.requestId);

  if (env.nodeEnv === 'development') {
    res.on('finish', () => {
      if (!req.path.startsWith('/api/')) {
        return;
      }

      const log = JSON.stringify({
        requestId: req.requestId,
        stage: req.analysisStage,
        status: res.statusCode,
        errorCode: req.errorCode ?? null,
        message: req.safeErrorMessage ?? 'Request completed.',
      });

      if (res.statusCode >= 400) {
        console.error(`[api-error] ${log}`);
      } else {
        console.info(`[api-request] ${log}`);
      }
    });
  }

  next();
}
