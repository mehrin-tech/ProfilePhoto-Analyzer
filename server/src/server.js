// Entry point: starts the HTTP server. Run this file with `npm run dev` or `npm start`.

import app from './app.js';
import { env } from './config/env.js';

const server = app.listen(env.port, () => {
  console.log(`API running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
});

// Friendly message for the most common startup problem
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${env.port} is already in use. Change PORT in .env or stop the other process.`);
  } else {
    console.error('Server failed to start:', err);
  }
  process.exit(1);
});

// Graceful shutdown: finish in-flight requests, then exit.
function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);
  server.close(() => process.exit(0));
  // Safety net: force exit if something hangs for more than 10 seconds
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Last-resort logging for bugs that slipped through
process.on('unhandledRejection', (reason) => {
  const reasonType = reason instanceof Error ? reason.name : typeof reason;
  console.error(`Unhandled promise rejection (${reasonType}).`);
});
process.on('uncaughtException', (err) => {
  const errorType = err instanceof Error ? err.name : typeof err;
  console.error(`Uncaught exception (${errorType}).`);
  process.exit(1);
});
