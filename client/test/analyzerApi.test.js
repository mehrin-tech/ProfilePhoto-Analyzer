import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import test, { after, afterEach } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
});

const [{ default: apiClient }, analyzerApi, analysisModule, { store }] = await Promise.all([
  vite.ssrLoadModule('/src/services/apiClient.js'),
  vite.ssrLoadModule('/src/services/analyzerApi.js'),
  vite.ssrLoadModule('/src/app/features/analysis/analysisSlice.js'),
  vite.ssrLoadModule('/src/app/store.js'),
]);

const { analyzeProfilePhoto, resetAnalysis, setPreviewUrl, setSelectedFile } = analysisModule;
const { getAnalysisErrorMessage, isAnalysisResponse, postProfilePhotoAnalysis } = analyzerApi;
const originalAdapter = apiClient.defaults.adapter;
const originalBaseUrl = apiClient.defaults.baseURL;

function createFile(name = 'profile.jpg', type = 'image/jpeg') {
  return new File(['image data'], name, { type });
}

function createValidResponse() {
  const category = {
    score: 2,
    status: 'assessed',
    confidence: 'high',
    uncertain: false,
    evidenceCode: 'supported_observation',
    observation: 'A visible property supports this assessment.',
    explanation: 'The validated observation supports the category assessment.',
  };
  const feedback = {
    category: 'Lighting',
    score: 2,
    reason: 'Lighting is even and adequate.',
    confidence: 'high',
    uncertain: false,
  };

  return {
    success: true,
    message: 'Photo analyzed successfully',
    data: {
      overallScore: 10,
      verdict: {
        status: 'rated',
        label: 'Excellent',
        description: 'Strong presentation across the assessed factors.',
      },
      scoreCompleteness: {
        status: 'complete',
        provisional: false,
        assessed: 5,
        total: 5,
        excludedCategories: [],
        uncertainCategories: [],
        methodologyNotice: 'Product thresholds are not scientific measurements.',
        calculation: 'sum_of_five_category_scores',
        explanation: 'All five categories were assessed.',
      },
      assessedCategories: 5,
      categoryBreakdown: {
        faceVisibility: category,
        lighting: category,
        imageQuality: category,
        expressionAndEyeVisibility: category,
        backgroundAndComposition: category,
      },
      strengths: [feedback],
      improvementAreas: [],
      suggestions: [
        {
          category: 'Lighting',
          suggestion: 'Try even natural light.',
          confidence: 'high',
          uncertain: false,
        },
      ],
      safetyStatus: 'none',
      safetyFlags: [],
      limitations: [],
    },
  };
}

function axiosFailure(config, { code = 'ERR_NETWORK', status, backendCode, requestId } = {}) {
  const response = status
    ? {
        data: {
          success: false,
          error: {
            code: backendCode,
            message: 'Internal test detail.',
            requestId,
          },
        },
        status,
        statusText: 'Request failed',
        headers: requestId ? { 'x-request-id': requestId } : {},
        config,
      }
    : undefined;

  return new AxiosError('Request failed.', code, config, undefined, response);
}

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
  apiClient.defaults.baseURL = originalBaseUrl;
  store.dispatch(resetAnalysis());
});

after(async () => {
  await vite.close();
});

test('posts one image in the image FormData field with the configured timeout', async () => {
  let observedConfig;
  apiClient.defaults.adapter = async (config) => {
    observedConfig = config;
    throw axiosFailure(config);
  };

  await assert.rejects(postProfilePhotoAnalysis(createFile()));

  assert.equal(observedConfig.url, '/api/analyze');
  assert.equal(observedConfig.method, 'post');
  assert.equal(observedConfig.timeout, 75_000);
  assert.ok(observedConfig.data instanceof FormData);
  assert.deepEqual([...observedConfig.data.keys()], ['image']);
  assert.equal(observedConfig.data.get('image').name, 'profile.jpg');
});

test('maps network, timeout, malformed response, and Gemini configuration errors safely', async () => {
  assert.match(
    getAnalysisErrorMessage(axiosFailure({}, { code: 'ERR_NETWORK' })),
    /Unable to reach/
  );
  assert.match(
    getAnalysisErrorMessage(axiosFailure({}, { code: 'ECONNABORTED' })),
    /longer than expected/
  );
  assert.match(
    getAnalysisErrorMessage(
      axiosFailure({}, { code: 'ERR_BAD_RESPONSE', status: 503, backendCode: 'GEMINI_NOT_CONFIGURED' })
    ),
    /not configured/
  );
  assert.match(
    getAnalysisErrorMessage(axiosFailure({}, { status: 401 })),
    /authentication or authorization/
  );
  assert.match(
    getAnalysisErrorMessage(axiosFailure({}, { status: 403 })),
    /authentication or authorization/
  );
  assert.match(
    getAnalysisErrorMessage(axiosFailure({}, { status: 413 })),
    /5 MB or smaller/
  );
  assert.match(
    getAnalysisErrorMessage(axiosFailure({}, { status: 429 })),
    /too many requests/
  );
  assert.match(
    getAnalysisErrorMessage(axiosFailure({}, { status: 500 })),
    /HTTP 500/
  );
  assert.match(
    getAnalysisErrorMessage(
      axiosFailure({}, {
        status: 400,
        backendCode: 'IMAGE_METADATA_MISMATCH',
        requestId: 'http-request-id',
      })
    ),
    /Request ID: http-request-id/
  );

  apiClient.defaults.adapter = async (config) => ({
    data: { success: true, message: 'Unexpected shape', data: {} },
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  });
  await assert.rejects(postProfilePhotoAnalysis(createFile()), (error) => {
    assert.equal(error.code, 'INVALID_ANALYSIS_RESPONSE');
    assert.match(getAnalysisErrorMessage(error), /does not match the analysis contract/);
    return true;
  });
});

test('identifies the legacy upload-only 200 response and preserves its request ID', async () => {
  apiClient.defaults.adapter = async (config) => ({
    data: {
      success: true,
      message: 'Image uploaded successfully',
      data: { filename: 'profile.png', mimeType: 'image/png', size: 1024 },
    },
    status: 200,
    statusText: 'OK',
    headers: { 'x-request-id': 'test-request-id' },
    config,
  });

  await assert.rejects(postProfilePhotoAnalysis(createFile('profile.png', 'image/png')), (error) => {
    assert.equal(error.code, 'OUTDATED_ANALYSIS_API_RESPONSE');
    assert.equal(error.requestId, 'test-request-id');
    assert.match(getAnalysisErrorMessage(error), /upload metadata instead of analysis results/);
    assert.match(getAnalysisErrorMessage(error), /test-request-id/);
    return true;
  });
});

test('accepts the actual report shape and rejects malformed nested response items', () => {
  const response = createValidResponse();
  assert.equal(isAnalysisResponse(response), true);

  const badSuggestion = JSON.parse(JSON.stringify(response));
  badSuggestion.data.suggestions[0] = null;
  assert.equal(isAnalysisResponse(badSuggestion), false);

  const badFeedback = JSON.parse(JSON.stringify(response));
  badFeedback.data.strengths[0].score = 3;
  assert.equal(isAnalysisResponse(badFeedback), false);

  const inconsistentCategory = JSON.parse(JSON.stringify(response));
  inconsistentCategory.data.categoryBreakdown.lighting.score = null;
  assert.equal(isAnalysisResponse(inconsistentCategory), false);
});

test('reports an unavailable backend as a connection problem', async () => {
  apiClient.defaults.baseURL = 'http://127.0.0.1:1';

  await assert.rejects(postProfilePhotoAnalysis(createFile()), (error) => {
    assert.match(getAnalysisErrorMessage(error), /Unable to reach/);
    return true;
  });
});

test('failed thunk preserves the selected image, blocks duplicate requests, and permits retry', async () => {
  const file = createFile();
  store.dispatch(setSelectedFile(file));
  store.dispatch(setPreviewUrl('blob:retry-preview'));
  let requestCount = 0;
  apiClient.defaults.adapter = async (config) => {
    requestCount += 1;
    await new Promise((resolve) => setTimeout(resolve, 25));
    throw axiosFailure(config, { code: 'ERR_NETWORK' });
  };

  const firstRequest = store.dispatch(analyzeProfilePhoto(file));
  const duplicateRequest = store.dispatch(analyzeProfilePhoto(file));
  const duplicateResult = await duplicateRequest;
  assert.equal(duplicateResult.meta.condition, true);

  const firstResult = await firstRequest;
  assert.equal(firstResult.type, 'analysis/analyzeProfilePhoto/rejected');
  assert.equal(requestCount, 1);
  assert.equal(store.getState().analysis.status, 'failed');
  assert.match(store.getState().analysis.error, /Unable to reach/);
  assert.equal(store.getState().analysis.selectedFile, file);
  assert.equal(store.getState().analysis.previewUrl, 'blob:retry-preview');

  await store.dispatch(analyzeProfilePhoto(file));
  assert.equal(requestCount, 2);
  assert.equal(store.getState().analysis.status, 'failed');
  assert.equal(store.getState().analysis.selectedFile, file);
});

test('successful thunk stores the validated backend response in Redux', async () => {
  const file = createFile();
  const response = createValidResponse();
  store.dispatch(setSelectedFile(file));
  store.dispatch(setPreviewUrl('blob:success-preview'));
  apiClient.defaults.adapter = async (config) => ({
    data: response,
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  });

  const result = await store.dispatch(analyzeProfilePhoto(file));

  assert.equal(result.type, 'analysis/analyzeProfilePhoto/fulfilled');
  assert.equal(store.getState().analysis.status, 'succeeded');
  assert.deepEqual(store.getState().analysis.result, response);
  assert.equal(store.getState().analysis.selectedFile, file);
  assert.equal(store.getState().analysis.previewUrl, 'blob:success-preview');
});
