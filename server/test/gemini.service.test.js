import assert from 'node:assert/strict';
import test from 'node:test';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { analyzeImageWithGemini } from '../src/services/gemini.service.js';
import { photoAnalysisSchema } from '../src/services/analysis.schema.js';
import { AppError } from '../src/utils/AppError.js';

function createAnalysis(overrides = {}) {
  return {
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
      evidence: 'The subject is evenly illuminated.',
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
      observation: 'The background is uncluttered.',
      rating: 2,
      evidence: 'The composition has no major distractions.',
      confidence: 'high',
      assessmentStatus: 'assessable',
      evidenceCode: 'uncluttered_and_well_framed',
    },
    overallObservations: 'The photo has limited visible detail.',
    limitations: ['The face is obscured, so face-related details cannot be assessed.'],
    safetyFlags: [],
    ...overrides,
  };
}

function createClient(responses) {
  const requests = [];

  return {
    requests,
    client: {
      interactions: {
        async create(request) {
          requests.push(request);
          const nextResponse = responses.shift();
          if (nextResponse instanceof Error) {
            throw nextResponse;
          }
          return { output_text: nextResponse };
        },
      },
    },
  };
}

function serviceOptions(client, overrides = {}) {
  return {
    apiKey: 'test-api-key',
    model: 'test-model-from-environment',
    client,
    ...overrides,
  };
}

test('sends image bytes inline and uses the configured model and JSON schema', async () => {
  const image = Buffer.from('image bytes');
  const analysis = createAnalysis();
  const { client, requests } = createClient([JSON.stringify(analysis)]);

  const result = await analyzeImageWithGemini(image, 'image/jpeg', serviceOptions(client));
  const request = requests[0];

  assert.deepEqual(result, analysis);
  assert.equal(request.model, 'test-model-from-environment');
  assert.equal(request.input[1].mime_type, 'image/jpeg');
  assert.equal(request.input[1].data, image.toString('base64'));
  assert.equal(request.response_format.mime_type, 'application/json');
  assert.equal(request.response_format.schema.additionalProperties, false);
  assert.equal(request.store, false);
});

for (const mimeType of ['image/jpeg', 'image/png', 'image/webp']) {
  test(`passes ${mimeType} through to Gemini`, async () => {
    const { client, requests } = createClient([JSON.stringify(createAnalysis())]);
    await analyzeImageWithGemini(Buffer.from('image bytes'), mimeType, serviceOptions(client));
    assert.equal(requests[0].input[1].mime_type, mimeType);
  });
}

test('makes one controlled retry for malformed output and then accepts valid analysis', async () => {
  const analysis = createAnalysis();
  const { client, requests } = createClient(['not JSON', JSON.stringify(analysis)]);

  const result = await analyzeImageWithGemini(
    Buffer.from('image bytes'),
    'image/jpeg',
    serviceOptions(client)
  );

  assert.deepEqual(result, analysis);
  assert.equal(requests.length, 2);
  assert.match(requests[1].input[0].text, /previous response did not match/i);
});

test('does not fabricate a result after two malformed responses', async () => {
  const { client, requests } = createClient(['{}', '{}']);

  await assert.rejects(
    analyzeImageWithGemini(Buffer.from('image bytes'), 'image/jpeg', serviceOptions(client)),
    (error) => error.code === 'GEMINI_INVALID_RESPONSE' && error.statusCode === 502
  );
  assert.equal(requests.length, 2);
});

test('rejects unknown analysis fields, missing factors, and out-of-range ratings', () => {
  const valid = createAnalysis();

  assert.equal(photoAnalysisSchema.safeParse({ ...valid, extra: true }).success, false);
  assert.equal(photoAnalysisSchema.safeParse({ ...valid, overallScore: 10 }).success, false);
  assert.equal(photoAnalysisSchema.safeParse({ ...valid, lighting: undefined }).success, false);
  assert.equal(
    photoAnalysisSchema.safeParse({
      ...valid,
      faceVisibility: { ...valid.faceVisibility, rating: 3 },
    }).success,
    false
  );
  assert.equal(
    photoAnalysisSchema.safeParse({
      ...valid,
      lighting: { ...valid.lighting, confidence: 'certain' },
    }).success,
    false
  );
  assert.equal(
    photoAnalysisSchema.safeParse({
      ...valid,
      safetyFlags: [{ category: 'ordinary_clothing', description: 'Clothing is visible.' }],
    }).success,
    false
  );
});

test('maps invalid API key errors to a safe client-facing error', async () => {
  const upstreamError = Object.assign(
    new Error('API key not valid: SECRET_VALUE'),
    { status: 400 }
  );
  const { client } = createClient([upstreamError]);

  await assert.rejects(
    analyzeImageWithGemini(
      Buffer.from('image bytes'),
      'image/jpeg',
      serviceOptions(client)
    ),
    (error) =>
      error.code === 'GEMINI_AUTHENTICATION_FAILED' &&
      !error.message.includes('SECRET_VALUE')
  );
});

test('requires both server-side Gemini settings', async () => {
  await assert.rejects(
    analyzeImageWithGemini(Buffer.from('image bytes'), 'image/jpeg', {
      apiKey: '',
      model: '',
    }),
    (error) => error.code === 'GEMINI_NOT_CONFIGURED' && error.statusCode === 503
  );
});

test('does not expose internal messages or stack traces in error responses or diagnostic metadata', () => {
  for (const error of [
    new AppError('Gemini is temporarily unavailable.', 503, 'GEMINI_UNAVAILABLE'),
    new Error('Provider request included SECRET_API_KEY and private data.'),
  ]) {
    let responseBody;
    const request = {
      method: 'POST',
      path: '/api/analyze',
      requestId: 'test-request-id',
    };
    const response = {
      headersSent: false,
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      },
      json(body) {
        responseBody = body;
        return this;
      },
    };

    errorHandler(error, request, response, () => {
      assert.fail('Unexpected error delegation');
    });

    assert.equal('stack' in responseBody.error, false);
    assert.equal(responseBody.error.requestId, request.requestId);
    assert.equal(JSON.stringify(responseBody).includes('SECRET_API_KEY'), false);
    assert.equal(JSON.stringify(responseBody).includes('private data'), false);
    assert.equal(request.errorCode, responseBody.error.code);
    assert.equal(request.safeErrorMessage, responseBody.error.message);
    assert.equal(JSON.stringify(request).includes('SECRET_API_KEY'), false);
    assert.equal(JSON.stringify(request).includes('private data'), false);
  }
});

test('maps timeouts and unavailable Gemini responses safely', async (t) => {
  const timeoutError = Object.assign(new Error('request timeout'), { name: 'TimeoutError' });
  const unavailableError = Object.assign(new Error('upstream failure'), { status: 503 });

  await t.test('timeout', async () => {
    const { client } = createClient([timeoutError]);
    await assert.rejects(
      analyzeImageWithGemini(
        Buffer.from('image bytes'),
        'image/jpeg',
        serviceOptions(client)
      ),
      (error) => error.code === 'GEMINI_TIMEOUT' && error.statusCode === 504
    );
  });

  await t.test('unavailable response', async () => {
    const { client } = createClient([unavailableError]);
    await assert.rejects(
      analyzeImageWithGemini(
        Buffer.from('image bytes'),
        'image/jpeg',
        serviceOptions(client)
      ),
      (error) => error.code === 'GEMINI_UNAVAILABLE' && error.statusCode === 503
    );
  });
});
