import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import test from 'node:test';

process.env.GEMINI_API_KEY = 'test-api-key';
process.env.GEMINI_MODEL = 'test-model';
process.env.NODE_ENV = 'test';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.RATE_LIMIT_MAX = '100';

const { default: app } = await import('../src/app.js');

const imageFixtures = [
  {
    filename: 'profile.jpg',
    mimeType: 'image/jpeg',
    bytes: Buffer.from(
      '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDy340/Gn4heDvjH470DQPHfibRNC0rXr+x0/TNN1i4t7azt4rh0ihiiRwscaIqqqqAAAAAAKKKK+4P0g//2Q==',
      'base64'
    ),
  },
  {
    filename: 'profile.png',
    mimeType: 'image/png',
    bytes: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lWQAAAAASUVORK5CYII=',
      'base64'
    ),
  },
  {
    filename: 'profile.webp',
    mimeType: 'image/webp',
    bytes: Buffer.from(
      'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==',
      'base64'
    ),
  },
];

const analysis = {
  faceVisibility: {
    observation: 'Face is clearly visible.',
    rating: 2,
    evidence: 'The face is unobstructed.',
    confidence: 'high',
    assessmentStatus: 'assessable',
    evidenceCode: 'clear_and_unobstructed',
    faceVisibilityStatus: 'clearly_visible',
  },
  lighting: {
    observation: 'Lighting is even.',
    rating: 2,
    evidence: 'The face is evenly illuminated.',
    confidence: 'high',
    assessmentStatus: 'assessable',
    evidenceCode: 'even_and_adequate',
  },
  imageQuality: {
    observation: 'The image is sharp.',
    rating: 2,
    evidence: 'Details appear clear.',
    confidence: 'high',
    assessmentStatus: 'assessable',
    evidenceCode: 'sharp_and_clear',
  },
  expressionAndEyeVisibility: {
    observation: 'Eyes are visible.',
    rating: 2,
    evidence: 'Both eyes can be seen.',
    confidence: 'high',
    assessmentStatus: 'assessable',
    evidenceCode: 'eyes_visible_and_expression_clear',
  },
  backgroundAndComposition: {
    observation: 'The background is simple.',
    rating: 2,
    evidence: 'There are no major distractions.',
    confidence: 'high',
    assessmentStatus: 'assessable',
    evidenceCode: 'uncluttered_and_well_framed',
  },
  overallObservations: 'The image has clear overall presentation.',
  limitations: [],
  safetyFlags: [],
};

function createMultipartImages(files) {
  const boundary = 'datepe-test-boundary';
  const parts = files.flatMap(({ filename, mimeType, bytes }) => [
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`
    ),
    bytes,
    Buffer.from('\r\n'),
  ]);
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  const body = Buffer.concat(parts);

  return { boundary, body };
}

function createMultipartImage(file) {
  return createMultipartImages([file]);
}

function createEmptyMultipart() {
  const boundary = 'datepe-test-boundary';
  return { boundary, body: Buffer.from(`--${boundary}--\r\n`) };
}

function createMultipartTextField() {
  const boundary = 'datepe-test-boundary';
  return {
    boundary,
    body: Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="note"\r\n\r\nextra data\r\n--${boundary}--\r\n`
    ),
  };
}

function postMultipart(port, boundary, body) {
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/analyze',
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': body.length,
          Connection: 'close',
        },
      },
      (response) => {
        let responseBody = '';
        response.setEncoding('utf8');
        response.on('data', (chunk) => {
          responseBody += chunk;
        });
        response.on('end', () => {
          resolve({
            statusCode: response.statusCode,
            headers: response.headers,
            body: JSON.parse(responseBody),
          });
        });
      }
    );

    request.on('error', reject);
    request.end(body);
  });
}

function sendHttpRequest(port, method, requestPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: requestPath,
        method,
        headers: { ...headers, Connection: 'close' },
      },
      (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          resolve({
            statusCode: response.statusCode,
            headers: response.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );

    request.on('error', reject);
    request.end();
  });
}

test('POST /api/analyze returns the validated analysis without image bytes', async () => {
  const originalFetch = globalThis.fetch;
  const seenImageMimeTypes = [];
  const server = app.listen(0, '127.0.0.1');

  await once(server, 'listening');
  globalThis.fetch = async (request) => {
    const body = await request.clone().json();
    assert.match(request.url, /\/interactions$/);
    assert.equal(body.model, 'test-model');
    assert.equal(body.store, false);
    seenImageMimeTypes.push(body.input[1].mime_type);

    return new Response(
      JSON.stringify({
        id: 'mock-interaction',
        status: 'completed',
        steps: [
          {
            type: 'model_output',
            content: [{ type: 'text', text: JSON.stringify(analysis) }],
          },
        ],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  };

  try {
    for (const fixture of imageFixtures) {
      const { boundary, body } = createMultipartImage(fixture);
      const response = await postMultipart(server.address().port, boundary, body);

      assert.equal(response.statusCode, 200);
      assert.equal(response.body.success, true);
      assert.equal(response.body.message, 'Photo analyzed successfully');
      assert.equal(response.body.data.overallScore, 10);
      assert.equal(response.body.data.verdict.label, 'Excellent');
      assert.equal(response.body.data.assessedCategories, 5);
      assert.equal(response.body.data.categoryBreakdown.faceVisibility.score, 2);
      assert.equal(response.body.data.safetyStatus, 'none');
      assert.match(response.headers['x-request-id'], /^[0-9a-f-]{36}$/i);
      assert.equal(JSON.stringify(response.body).includes(fixture.bytes.toString('base64')), false);
    }

    assert.deepEqual(seenImageMimeTypes, imageFixtures.map((fixture) => fixture.mimeType));
  } finally {
    globalThis.fetch = originalFetch;
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('rejects unsupported, invalid, missing, mismatched, multiple, and oversized uploads', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('Gemini must not be called for rejected uploads.');
  };
  const server = app.listen(0, '127.0.0.1');

  await once(server, 'listening');

  const jpegBytes = imageFixtures[0].bytes;
  const oversizedBytes = Buffer.concat([
    jpegBytes,
    Buffer.alloc(5 * 1024 * 1024 + 1 - jpegBytes.length),
  ]);
  const cases = [
    {
      name: 'PDF signature',
      ...createMultipartImage({
        filename: 'document.pdf',
        mimeType: 'application/pdf',
        bytes: Buffer.from('%PDF-1.7\n'),
      }),
      expectedStatus: 415,
      expectedCode: 'UNSUPPORTED_IMAGE_TYPE',
    },
    {
      name: 'unrecognized image content',
      ...createMultipartImage({
        filename: 'photo.jpg',
        mimeType: 'image/jpeg',
        bytes: Buffer.from('not an image'),
      }),
      expectedStatus: 400,
      expectedCode: 'INVALID_IMAGE',
    },
    {
      name: 'empty file',
      ...createMultipartImage({
        filename: 'empty.jpg',
        mimeType: 'image/jpeg',
        bytes: Buffer.alloc(0),
      }),
      expectedStatus: 400,
      expectedCode: 'INVALID_IMAGE',
    },
    {
      name: 'missing image field',
      ...createEmptyMultipart(),
      expectedStatus: 400,
      expectedCode: 'IMAGE_REQUIRED',
    },
    {
      name: 'unexpected multipart text field',
      ...createMultipartTextField(),
      expectedStatus: 400,
      expectedCode: 'INVALID_UPLOAD',
    },
    {
      name: 'mismatched MIME type',
      ...createMultipartImage({
        filename: 'photo.png',
        mimeType: 'image/png',
        bytes: jpegBytes,
      }),
      expectedStatus: 400,
      expectedCode: 'IMAGE_METADATA_MISMATCH',
    },
    {
      name: 'fake image extension',
      ...createMultipartImage({
        filename: 'photo.png',
        mimeType: 'image/jpeg',
        bytes: jpegBytes,
      }),
      expectedStatus: 400,
      expectedCode: 'IMAGE_METADATA_MISMATCH',
    },
    {
      name: 'second uploaded file',
      ...createMultipartImages([
        imageFixtures[0],
        { ...imageFixtures[1], filename: 'second.png' },
      ]),
      expectedStatus: 400,
      expectedCode: 'INVALID_UPLOAD',
    },
    {
      name: 'file larger than 5 MB',
      ...createMultipartImage({
        filename: 'large.jpg',
        mimeType: 'image/jpeg',
        bytes: oversizedBytes,
      }),
      expectedStatus: 413,
      expectedCode: 'PAYLOAD_TOO_LARGE',
    },
  ];

  try {
    for (const uploadCase of cases) {
      const response = await postMultipart(
        server.address().port,
        uploadCase.boundary,
        uploadCase.body
      );

      assert.equal(response.statusCode, uploadCase.expectedStatus, uploadCase.name);
      assert.equal(response.body.error.code, uploadCase.expectedCode, uploadCase.name);
      assert.equal('stack' in response.body.error, false, uploadCase.name);
      assert.equal(response.body.error.requestId, response.headers['x-request-id']);
    }
  } finally {
    globalThis.fetch = originalFetch;
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('allows only the configured browser origin and applies API rate limiting', async () => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');

  try {
    const allowedPreflight = await sendHttpRequest(
      server.address().port,
      'OPTIONS',
      '/api/analyze',
      {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type',
      }
    );
    assert.equal(allowedPreflight.statusCode, 204);
    assert.equal(
      allowedPreflight.headers['access-control-allow-origin'],
      'http://localhost:5173'
    );

    const disallowedPreflight = await sendHttpRequest(
      server.address().port,
      'OPTIONS',
      '/api/analyze',
      {
        Origin: 'https://unlisted.invalid',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type',
      }
    );
    assert.equal(disallowedPreflight.headers['access-control-allow-origin'], undefined);

    const health = await sendHttpRequest(
      server.address().port,
      'GET',
      '/api/health',
      { Origin: 'http://localhost:5173' }
    );
    assert.equal(health.statusCode, 200);
    assert.equal(health.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(health.headers['ratelimit-limit'], '100');
    assert.match(health.headers['x-request-id'], /^[0-9a-f-]{36}$/i);
    assert.equal(health.headers['access-control-expose-headers'], 'X-Request-ID');

    let rateLimitedResponse;
    for (let attempt = 0; attempt < 110; attempt += 1) {
      rateLimitedResponse = await sendHttpRequest(
        server.address().port,
        'GET',
        '/api/health',
        { Origin: 'http://localhost:5173' }
      );
      if (rateLimitedResponse.statusCode === 429) {
        break;
      }
    }

    assert.equal(rateLimitedResponse.statusCode, 429);
    assert.equal(JSON.parse(rateLimitedResponse.body).error.code, 'RATE_LIMITED');
    assert.equal(
      JSON.parse(rateLimitedResponse.body).error.requestId,
      rateLimitedResponse.headers['x-request-id']
    );
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
