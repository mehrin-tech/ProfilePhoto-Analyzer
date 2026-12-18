// Controller = the function that actually handles a request and sends the response.
// This one answers "is the server alive?". It touches no database or external service,
// so it is a fast, safe check for you (and for hosting platforms) to call.

export function getHealth(req, res) {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'datepe-photo-analyzer-api',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
}
