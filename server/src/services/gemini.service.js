import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { photoAnalysisJsonSchema, photoAnalysisSchema } from './analysis.schema.js';
import { getAnalysisPrompt } from './prompts/analysis.prompt.js';

const REQUEST_TIMEOUT_MS = 30_000;
const MAX_RESPONSE_ATTEMPTS = 2;

function createGeminiClient(apiKey) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: REQUEST_TIMEOUT_MS,
      retryOptions: { attempts: 1 },
    },
  });
}

function parseAnalysisResponse(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return null;
  }

  try {
    const parsedJson = JSON.parse(text);
    const validation = photoAnalysisSchema.safeParse(parsedJson);
    return validation.success ? validation.data : null;
  } catch {
    return null;
  }
}

function toGeminiAppError(error) {
  const status = Number(error?.status ?? error?.statusCode);
  const message = typeof error?.message === 'string' ? error.message : '';
  const timedOut =
    error?.name === 'AbortError' ||
    error?.name === 'TimeoutError' ||
    ['ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'ECONNABORTED'].includes(error?.code) ||
    /timed?\s*out|timeout|deadline exceeded/i.test(message);

  if (timedOut) {
    return new AppError(
      'Gemini analysis timed out. Please try again.',
      504,
      'GEMINI_TIMEOUT'
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    /invalid api key|api key.*not valid|authentication failed/i.test(message)
  ) {
    return new AppError(
      'Gemini authentication failed. Check the server API key configuration.',
      502,
      'GEMINI_AUTHENTICATION_FAILED'
    );
  }

  if (status === 429) {
    return new AppError(
      'Gemini is temporarily rate-limited. Please try again later.',
      503,
      'GEMINI_UNAVAILABLE'
    );
  }

  if (!status || status >= 500 || status === 408) {
    return new AppError(
      'Gemini is temporarily unavailable. Please try again later.',
      503,
      'GEMINI_UNAVAILABLE'
    );
  }

  return new AppError(
    'Gemini could not process the analysis request.',
    502,
    'GEMINI_REQUEST_FAILED'
  );
}

export async function analyzeImageWithGemini(imageBuffer, mimeType, overrides = {}) {
  const apiKey = overrides.apiKey ?? env.geminiApiKey;
  const model = overrides.model ?? env.geminiModel;

  if (!apiKey || !model) {
    throw new AppError(
      'Gemini is not configured. Set GEMINI_API_KEY and GEMINI_MODEL in the server environment.',
      503,
      'GEMINI_NOT_CONFIGURED'
    );
  }

  let client = overrides.client;
  if (!client) {
    try {
      client = createGeminiClient(apiKey);
    } catch (error) {
      throw toGeminiAppError(error);
    }
  }

  for (let attempt = 0; attempt < MAX_RESPONSE_ATTEMPTS; attempt += 1) {
    let response;

    try {
      response = await client.interactions.create({
        model,
        input: [
          { type: 'text', text: getAnalysisPrompt(attempt > 0) },
          {
            type: 'image',
            data: imageBuffer.toString('base64'),
            mime_type: mimeType,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: photoAnalysisJsonSchema,
        },
        store: false,
      });
    } catch (error) {
      throw toGeminiAppError(error);
    }

    const analysis = parseAnalysisResponse(response?.output_text);
    if (analysis) {
      return analysis;
    }
  }

  throw new AppError(
    'Gemini returned an invalid analysis response. Please try again.',
    502,
    'GEMINI_INVALID_RESPONSE'
  );
}
