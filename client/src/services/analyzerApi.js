import axios from 'axios';
import apiClient from './apiClient.js';

export const ANALYSIS_REQUEST_TIMEOUT_MS = 75_000;

const CATEGORY_KEYS = [
  'faceVisibility',
  'lighting',
  'imageQuality',
  'expressionAndEyeVisibility',
  'backgroundAndComposition',
];

const BACKEND_ERROR_MESSAGES = {
  IMAGE_REQUIRED: 'Choose a photo before starting the analysis.',
  INVALID_UPLOAD: 'Choose one supported image file.',
  INVALID_IMAGE: 'This file is not a valid supported image. Choose another photo.',
  UNSUPPORTED_IMAGE_TYPE: 'Choose a JPEG, PNG, or WebP photo.',
  IMAGE_METADATA_MISMATCH: 'The image type could not be verified. Choose another photo.',
  PAYLOAD_TOO_LARGE: 'Your photo must be 5 MB or smaller.',
  RATE_LIMITED: 'There have been too many requests. Please wait a moment and retry.',
  GEMINI_TIMEOUT: 'Analysis took longer than expected. Please try again.',
  GEMINI_AUTHENTICATION_FAILED: 'Gemini rejected the server credentials. Verify backend configuration.',
  GEMINI_NOT_CONFIGURED:
    'The analysis service is not configured. Set GEMINI_API_KEY and GEMINI_MODEL in the server environment, then restart the API.',
  GEMINI_UNAVAILABLE:
    'The photo analysis service is temporarily unavailable. Please try again later.',
  GEMINI_REQUEST_FAILED:
    'Gemini rejected the analysis request. Check that the configured model supports image input and structured JSON.',
  GEMINI_INVALID_RESPONSE:
    'Gemini did not return valid structured analysis after retry. Check the server request log.',
  FAIRNESS_VALIDATION_FAILED:
    'The model response failed the approved photo-only checks. Retry or inspect the server request log.',
  INTERNAL_ERROR: 'The API encountered an internal error. Check the server log using the request ID.',
  INVALID_JSON: 'The API request body was malformed.',
};

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isScore(value) {
  return value === null || (Number.isFinite(value) && value >= 0 && value <= 10);
}

function isConfidence(value) {
  return ['high', 'medium', 'low'].includes(value);
}

function isCategoryResult(value) {
  return (
    isRecord(value) &&
    (value.score === null ||
      (Number.isInteger(value.score) && value.score >= 0 && value.score <= 2)) &&
    ['assessed', 'assessed_with_low_confidence', 'insufficient_evidence'].includes(value.status) &&
    isConfidence(value.confidence) &&
    typeof value.uncertain === 'boolean' &&
    typeof value.observation === 'string' &&
    typeof value.explanation === 'string' &&
    (value.evidenceCode === null || typeof value.evidenceCode === 'string') &&
    ((value.status === 'insufficient_evidence') === (value.score === null)) &&
    (value.status !== 'assessed_with_low_confidence' ||
      (value.confidence === 'low' && value.score === 1 && value.uncertain))
  );
}

function isFeedbackItem(value) {
  return (
    isRecord(value) &&
    typeof value.category === 'string' &&
    Number.isInteger(value.score) &&
    value.score >= 0 &&
    value.score <= 2 &&
    typeof value.reason === 'string' &&
    isConfidence(value.confidence) &&
    typeof value.uncertain === 'boolean'
  );
}

function isSuggestion(value) {
  return (
    isRecord(value) &&
    typeof value.category === 'string' &&
    typeof value.suggestion === 'string' &&
    isConfidence(value.confidence) &&
    typeof value.uncertain === 'boolean'
  );
}

function isUploadOnlyResponse(response) {
  const { data } = isRecord(response) ? response : {};

  return (
    response?.success === true &&
    isRecord(data) &&
    typeof data.filename === 'string' &&
    typeof data.mimeType === 'string' &&
    Number.isFinite(data.size) &&
    !('overallScore' in data)
  );
}

export function isAnalysisResponse(response) {
  if (
    !isRecord(response) ||
    response.success !== true ||
    typeof response.message !== 'string' ||
    !isRecord(response.data)
  ) {
    return false;
  }

  const { data } = response;
  const categoryKeys = isRecord(data.categoryBreakdown)
    ? Object.keys(data.categoryBreakdown).sort()
    : [];
  const expectedCategoryKeys = [...CATEGORY_KEYS].sort();
  const verdictStatuses = [
    'rated',
    'provisional',
    'insufficient_for_profile_review',
    'insufficient_evidence',
  ];
  const completeness = data.scoreCompleteness;

  return (
    isScore(data.overallScore) &&
    isRecord(data.verdict) &&
    verdictStatuses.includes(data.verdict.status) &&
    typeof data.verdict.label === 'string' &&
    typeof data.verdict.description === 'string' &&
    isRecord(completeness) &&
    ['complete', 'provisional'].includes(completeness.status) &&
    typeof completeness.provisional === 'boolean' &&
    Number.isInteger(completeness.assessed) &&
    completeness.assessed >= 0 &&
    completeness.assessed <= CATEGORY_KEYS.length &&
    completeness.total === CATEGORY_KEYS.length &&
    Array.isArray(completeness.excludedCategories) &&
    completeness.excludedCategories.every((category) => typeof category === 'string') &&
    Array.isArray(completeness.uncertainCategories) &&
    completeness.uncertainCategories.every((category) => typeof category === 'string') &&
    typeof completeness.methodologyNotice === 'string' &&
    [
      'average_of_assessed_categories_normalized_to_10',
      'sum_of_five_category_scores',
    ].includes(completeness.calculation) &&
    typeof completeness.explanation === 'string' &&
    Number.isInteger(data.assessedCategories) &&
    data.assessedCategories >= 0 &&
    data.assessedCategories <= CATEGORY_KEYS.length &&
    data.assessedCategories === completeness.assessed &&
    categoryKeys.length === expectedCategoryKeys.length &&
    categoryKeys.every((key, index) => key === expectedCategoryKeys[index]) &&
    CATEGORY_KEYS.every((key) => isCategoryResult(data.categoryBreakdown[key])) &&
    Array.isArray(data.strengths) &&
    data.strengths.every(isFeedbackItem) &&
    Array.isArray(data.improvementAreas) &&
    data.improvementAreas.every(isFeedbackItem) &&
    Array.isArray(data.suggestions) &&
    data.suggestions.every(isSuggestion) &&
    ['none', 'review_required', 'blocked'].includes(data.safetyStatus) &&
    Array.isArray(data.safetyFlags) &&
    data.safetyFlags.every(
      (flag) =>
        isRecord(flag) &&
        typeof flag.category === 'string' &&
        ['blocked', 'review_required'].includes(flag.status) &&
        typeof flag.description === 'string'
    ) &&
    Array.isArray(data.limitations) &&
    data.limitations.every((limitation) => typeof limitation === 'string')
  );
}

function includeRequestId(message, error) {
  const headers = error?.response?.headers;
  const requestId =
    error?.requestId ??
    error?.response?.data?.error?.requestId ??
    headers?.['x-request-id'] ??
    headers?.get?.('X-Request-ID');

  return typeof requestId === 'string' && requestId
    ? `${message} (Request ID: ${requestId})`
    : message;
}

export function getAnalysisErrorMessage(error) {
  let message;

  if (error?.code === 'OUTDATED_ANALYSIS_API_RESPONSE') {
    message =
      'The backend returned upload metadata instead of analysis results. Restart it from the current server source, then retry.';
  } else if (error?.code === 'INVALID_ANALYSIS_RESPONSE') {
    message =
      'The backend response does not match the analysis contract. Check that frontend and backend versions match.';
  } else if (axios.isAxiosError(error)) {
    if (
      ['ECONNABORTED', 'ETIMEDOUT'].includes(error.code) ||
      /timeout|timed out/i.test(error.message)
    ) {
      message = 'Analysis took longer than expected. Please try again.';
    } else if (!error.response) {
      message = 'Unable to reach the photo analysis service. Check your connection and try again.';
    } else {
      const backendCode = error.response.data?.error?.code;
      const status = error.response.status;

      if (typeof backendCode === 'string' && BACKEND_ERROR_MESSAGES[backendCode]) {
        message = BACKEND_ERROR_MESSAGES[backendCode];
      } else if (status === 401 || status === 403) {
        message = 'The API rejected the request due to authentication or authorization.';
      } else if (status === 413) {
        message = 'Your photo must be 5 MB or smaller.';
      } else if (status === 429) {
        message = 'There have been too many requests. Please wait a moment and retry.';
      } else if (status === 400) {
        message =
          'The API rejected the upload. Verify the image field, file type, and image contents.';
      } else if (status >= 500) {
        message = `The photo analysis API returned HTTP ${status}. Check the server log using the request ID.`;
      } else {
        message = `The API rejected the request with HTTP ${status}.`;
      }
    }
  } else {
    message = 'We could not analyze this photo. Please try again.';
  }

  return includeRequestId(message, error);
}

export async function postProfilePhotoAnalysis(file) {
  const formData = new FormData();
  formData.append('image', file, file.name);

  const response = await apiClient.post('/api/analyze', formData, {
    timeout: ANALYSIS_REQUEST_TIMEOUT_MS,
  });

  if (!isAnalysisResponse(response.data)) {
    const isLegacyUploadResponse = isUploadOnlyResponse(response.data);
    const error = new Error(
      isLegacyUploadResponse
        ? 'The backend returned the upload-only response.'
        : 'The backend response does not match the analysis contract.'
    );
    error.code = isLegacyUploadResponse
      ? 'OUTDATED_ANALYSIS_API_RESPONSE'
      : 'INVALID_ANALYSIS_RESPONSE';
    error.requestId =
      response.headers?.['x-request-id'] ?? response.headers?.get?.('X-Request-ID');
    throw error;
  }

  return response.data;
}
