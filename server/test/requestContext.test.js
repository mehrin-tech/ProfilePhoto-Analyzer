import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NODE_ENV = 'development';

const { requestContext } = await import('../src/middleware/requestContext.js');

test('logs a development error with request ID, stage, status and safe message only', () => {
  const loggedErrors = [];
  const originalConsoleError = console.error;
  const originalConsoleInfo = console.info;
  let finishHandler;
  const headers = {};
  const request = {
    method: 'POST',
    path: '/api/analyze',
  };
  const response = {
    statusCode: 502,
    setHeader(name, value) {
      headers[name] = value;
    },
    on(eventName, handler) {
      if (eventName === 'finish') {
        finishHandler = handler;
      }
    },
  };

  console.error = (message) => loggedErrors.push(message);
  console.info = () => {};
  try {
    requestContext(request, response, () => {});
    request.analysisStage = 'gemini_response_validation';
    request.errorCode = 'GEMINI_INVALID_RESPONSE';
    request.safeErrorMessage = 'Gemini returned an invalid response.';
    finishHandler();
  } finally {
    console.error = originalConsoleError;
    console.info = originalConsoleInfo;
  }

  assert.equal(headers['X-Request-ID'], request.requestId);
  assert.match(request.requestId, /^[0-9a-f-]{36}$/i);
  assert.equal(loggedErrors.length, 1);
  assert.ok(loggedErrors[0].startsWith('[api-error] '));

  const log = JSON.parse(loggedErrors[0].slice('[api-error] '.length));
  assert.equal(log.requestId, request.requestId);
  assert.equal(log.stage, 'gemini_response_validation');
  assert.equal(log.status, 502);
  assert.equal(log.errorCode, 'GEMINI_INVALID_RESPONSE');
  assert.equal(log.message, 'Gemini returned an invalid response.');
  assert.equal(loggedErrors.join('').includes('API_KEY'), false);
  assert.equal(loggedErrors.join('').includes('image buffer'), false);
});
