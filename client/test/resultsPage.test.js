import assert from 'node:assert/strict';
import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { renderToStaticMarkup } from 'react-dom/server';
import test, { after } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
});

const [pageModule, sliceModule] = await Promise.all([
  vite.ssrLoadModule('/src/pages/ResultsPage.jsx'),
  vite.ssrLoadModule('/src/app/features/analysis/analysisSlice.js'),
]);

const ResultsPage = pageModule.default;
const {
  default: analysisReducer,
  resetAnalysis,
  setPreviewUrl,
  setSelectedFile,
} = sliceModule;

const categoryKeys = [
  'faceVisibility',
  'lighting',
  'imageQuality',
  'expressionAndEyeVisibility',
  'backgroundAndComposition',
];

function category(score) {
  return {
    score,
    status: 'assessed',
    confidence: 'high',
    uncertain: false,
    evidenceCode: 'supported_observation',
    observation: 'The photo provides a clearly observable presentation detail.',
    explanation: 'The validated observation supports this category assessment.',
  };
}

function createResponse() {
  const categoryScores = [2, 2, 1, 2, 1];
  const categoryBreakdown = Object.fromEntries(
    categoryKeys.map((key, index) => [key, category(categoryScores[index])]),
  );

  return {
    success: true,
    message: 'Photo analyzed successfully',
    data: {
      overallScore: 8,
      verdict: {
        status: 'rated',
        label: 'Good',
        description: 'This photo has a good presentation across the assessed factors.',
      },
      scoreCompleteness: {
        status: 'complete',
        provisional: false,
        assessed: 5,
        total: 5,
        excludedCategories: [],
        uncertainCategories: [],
        methodologyNotice: 'Scores use configurable product rules, not scientific measurements.',
        calculation: 'sum_of_five_category_scores',
        explanation: 'All five categories were assessed using high-confidence evidence.',
      },
      assessedCategories: 5,
      categoryBreakdown,
      strengths: [
        {
          category: 'Face visibility',
          score: 2,
          reason: 'The face is clearly visible.',
          confidence: 'high',
          uncertain: false,
        },
      ],
      improvementAreas: [
        {
          category: 'Image quality',
          score: 1,
          reason: 'The image could be sharper.',
          confidence: 'high',
          uncertain: false,
        },
      ],
      suggestions: [
        {
          category: 'Image quality',
          suggestion: 'Use a sharper, higher-resolution image.',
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

function renderPage(result, onStartOver = () => {}) {
  const store = configureStore({
    reducer: { analysis: analysisReducer },
    preloadedState: {
      analysis: {
        status: result ? 'succeeded' : 'idle',
        selectedFile: null,
        previewUrl: null,
        result,
        error: null,
      },
    },
  });

  return renderToStaticMarkup(
    React.createElement(
      Provider,
      { store },
      React.createElement(ResultsPage, { onStartOver }),
    ),
  );
}

after(async () => {
  await vite.close();
});

test('renders all five backend categories, their scores, and returned explanations', () => {
  const html = renderPage(createResponse());

  for (const label of [
    'Face Visibility',
    'Lighting',
    'Image Quality',
    'Expression and Eye Visibility',
    'Background and Composition',
  ]) {
    assert.ok(html.includes(label), `expected ${label} to appear`);
  }

  assert.equal((html.match(/role="progressbar"/g) ?? []).length, 5);
  assert.ok(html.includes('The validated observation supports this category assessment.'));
  assert.match(html, /Overall score out of 10"><span[^>]*>8<\/span>/);
  assert.ok(html.includes('This photo has a good presentation'));
});

test('marks incomplete results as provisional and does not render missing evidence as zero', () => {
  const response = createResponse();
  response.data.overallScore = 8.8;
  response.data.assessedCategories = 4;
  response.data.verdict = {
    status: 'provisional',
    label: 'Excellent',
    description: 'The available photo presentation factors were assessed.',
  };
  response.data.scoreCompleteness = {
    ...response.data.scoreCompleteness,
    status: 'provisional',
    provisional: true,
    assessed: 4,
    excludedCategories: ['Background and composition'],
    explanation: 'Four of five categories were assessed; the result is provisional.',
    calculation: 'average_of_assessed_categories_normalized_to_10',
  };
  response.data.categoryBreakdown.backgroundAndComposition = {
    score: null,
    status: 'insufficient_evidence',
    confidence: 'low',
    uncertain: true,
    evidenceCode: null,
    observation: 'This factor could not be reliably assessed.',
    explanation: 'No score is assigned when validated evidence is missing or inconsistent.',
  };

  const html = renderPage(response);

  assert.ok(html.includes('Provisional or incomplete analysis'));
  assert.ok(html.includes('4 of 5 categories assessed'));
  assert.ok(html.includes('Insufficient evidence'));
  assert.match(html, />—<span[^>]*>\/ 2<\/span>/);
  assert.ok(html.includes('No score is assigned when validated evidence is missing or inconsistent.'));
  assert.equal((html.match(/role="progressbar"/g) ?? []).length, 4);
});

test('shows explicit empty states for strengths, improvement areas, and suggestions', () => {
  const response = createResponse();
  response.data.strengths = [];
  response.data.improvementAreas = [];
  response.data.suggestions = [];

  const html = renderPage(response);

  assert.ok(html.includes('No strengths were returned for this analysis.'));
  assert.ok(html.includes('No improvement areas were returned for this analysis.'));
  assert.ok(html.includes('No specific suggestions were returned for this photo.'));
});

test('shows safety flags and limitations separately from the presentation score', () => {
  const response = createResponse();
  response.data.safetyStatus = 'review_required';
  response.data.safetyFlags = [
    {
      category: 'hateful_or_harassing_content',
      status: 'review_required',
      description: 'A possible moderation concern needs human review.',
    },
  ];
  response.data.limitations = ['One category was uncertain.'];

  const html = renderPage(response);

  assert.ok(html.includes('Safety and moderation'));
  assert.ok(html.includes('Hateful or harassing content'));
  assert.ok(html.includes('A possible moderation concern needs human review.'));
  assert.ok(html.includes('One category was uncertain.'));
  assert.ok(html.indexOf('Overall photo presentation score') < html.indexOf('Safety and moderation'));
});

test('explains that results are unavailable after refresh and offers upload recovery', () => {
  const html = renderPage(null);

  assert.ok(html.includes('Results aren’t available'));
  assert.ok(html.includes('refreshing can clear them'));
  assert.ok(html.includes('Back to Upload'));
});

test('resetting after analysis clears the result, file, and preview URL', () => {
  const file = new File(['image'], 'profile.jpg', { type: 'image/jpeg' });
  let state = analysisReducer(undefined, { type: '@@test/init' });
  state = analysisReducer(state, setSelectedFile(file));
  state = analysisReducer(state, setPreviewUrl('blob:test-preview'));
  state = analysisReducer(state, {
    type: 'analysis/analyzeProfilePhoto/fulfilled',
    payload: createResponse(),
  });

  assert.equal(state.status, 'succeeded');
  assert.ok(state.result);

  state = analysisReducer(state, resetAnalysis());

  assert.equal(state.status, 'idle');
  assert.equal(state.selectedFile, null);
  assert.equal(state.previewUrl, null);
  assert.equal(state.result, null);
  assert.equal(state.error, null);
});
