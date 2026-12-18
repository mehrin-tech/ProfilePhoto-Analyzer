// Builds the Express app: security middleware, routes and error handling.
// It does NOT start listening on a port; that is server.js's job.
// (Keeping them separate makes the app easy to test later.)

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { requestContext } from './middleware/requestContext.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

const app = express();

app.use(requestContext);

// 1. Helmet: sets safe HTTP response headers (hides server info, blocks sniffing, etc.)
app.use(helmet());

// 2. CORS: only the frontend origin(s) from .env may call this API from a browser.
// app.use(
//   cors({
//     origin: env.clientOrigins,
//     methods: ['GET', 'POST'],
//     exposedHeaders: ['X-Request-ID'],
//     maxAge: 600, // browsers may cache the CORS preflight answer for 10 minutes
//   })
// );

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.clientOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    exposedHeaders: ['X-Request-ID'],
    maxAge: 600,
  })
);


// 3. Rate limit all /api requests. It sits before body parsing,
//    so abusive clients are rejected cheaply.
app.use('/api', apiLimiter);

// 4. Parse JSON bodies with a small size cap. Photo uploads use Multer on their route.
app.use(express.json({ limit: '10kb' }));

// 5. Routes
app.use('/api', apiRoutes);

// 6. Anything unmatched becomes a 404, and every error flows to one handler.
//    These two MUST stay last.
app.use(notFound);
app.use(errorHandler);

export default app;
