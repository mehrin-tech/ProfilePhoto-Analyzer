import assert from 'node:assert/strict';
import test from 'node:test';
import { SCORING_CONFIG } from '../src/config/scoring.config.js';
import { getVerdict, scoreAnalysis } from '../src/services/scoring.service.js';
import { generateSuggestions } from '../src/services/suggestions.service.js';

const CATEGORY_KEYS = Object.keys(SCORING_CONFIG.categories);

function factorForScore(categoryKey, score, overrides = {}) {
  const criteria = SCORING_CONFIG.categories[categoryKey].criteria;
  const evidenceCode = Object.keys(criteria).find((code) => criteria[code].score === score);
  const factor = {
    observation: 'A visible property supports this assessment.',
    evidence: 'The image provides visible evidence for the selected category code.',
    rating: score,
    confidence: 'high',
    assessmentStatus: 'assessable',
    evidenceCode,
    ...overrides,
  };

  if (categoryKey === 'faceVisibility') {
    factor.faceVisibilityStatus = 'clearly_visible';
  }

  return factor;
}

function makeAnalysis(scores = [2, 2, 2, 2, 2], overrides = {}) {
  return {
    faceVisibility: factorForScore('faceVisibility', scores[0]),
    lighting: factorForScore('lighting', scores[1]),
    imageQuality: factorForScore('imageQuality', scores[2]),
    expressionAndEyeVisibility: factorForScore('expressionAndEyeVisibility', scores[3]),
    backgroundAndComposition: factorForScore('backgroundAndComposition', scores[4]),
    overallObservations: 'The photo presentation can be assessed.',
    limitations: [],
    safetyFlags: [],
    ...overrides,
  };
}

test('maps each of the five category evidence codes to all three configured scores', () => {
  for (const key of CATEGORY_KEYS) {
    for (const score of [0, 1, 2]) {
      const scores = [2, 2, 2, 2, 2];
      scores[CATEGORY_KEYS.indexOf(key)] = score;

      const result = scoreAnalysis(makeAnalysis(scores));
      assert.equal(result.categoryBreakdown[key].score, score, `${key} score ${score}`);
    }
  }
});

test('sums all five validated category scores without trusting an overall AI score', () => {
  const result = scoreAnalysis(
    makeAnalysis([2, 1, 0, 2, 1], { overallScore: 999, totalScore: 999 })
  );

  assert.equal(result.overallScore, 6);
  assert.equal(result.assessedCategories, 5);
  assert.equal(result.verdict.label, 'Needs Improvement');
  assert.equal('overallScore' in result.categoryBreakdown, false);
});

test('normalizes incomplete evidence to ten and marks the result provisional', () => {
  const analysis = makeAnalysis([2, 2, 1, 1, 2]);
  analysis.backgroundAndComposition = factorForScore('backgroundAndComposition', 1, {
    assessmentStatus: 'insufficient_evidence',
    evidenceCode: 'cannot_assess',
    rating: 1,
  });

  const result = scoreAnalysis(analysis);

  assert.equal(result.assessedCategories, 4);
  assert.equal(result.overallScore, 7.5);
  assert.equal(result.scoreCompleteness.provisional, true);
  assert.deepEqual(result.scoreCompleteness.excludedCategories, ['Background and composition']);
});

test('does not score missing evidence or inconsistent evidence-code ratings', () => {
  const missing = makeAnalysis();
  missing.lighting.evidence = '   ';
  const mismatch = makeAnalysis();
  mismatch.imageQuality.rating = 0;

  assert.equal(scoreAnalysis(missing).categoryBreakdown.lighting.score, null);
  assert.equal(scoreAnalysis(mismatch).categoryBreakdown.imageQuality.score, null);
});

test('low confidence receives only a neutral score when meaningful evidence is available', () => {
  const analysis = makeAnalysis([2, 0, 2, 2, 2]);
  analysis.lighting.confidence = 'low';

  const result = scoreAnalysis(analysis);
  const category = result.categoryBreakdown.lighting;

  assert.equal(category.score, 1);
  assert.equal(category.status, 'assessed_with_low_confidence');
  assert.equal(result.improvementAreas.some((area) => area.category === 'Lighting'), false);
  assert.equal(generateSuggestions(result.categoryBreakdown).some((item) => item.category === 'Lighting'), false);
});

test('low-confidence observations without meaningful evidence are excluded', () => {
  const analysis = makeAnalysis();
  analysis.lighting.confidence = 'low';
  analysis.lighting.assessmentStatus = 'insufficient_evidence';
  analysis.lighting.evidenceCode = 'cannot_assess';
  analysis.lighting.rating = 1;

  const result = scoreAnalysis(analysis);

  assert.equal(result.categoryBreakdown.lighting.score, null);
  assert.equal(result.scoreCompleteness.provisional, true);
});

test('returns no total score when every category lacks assessable evidence', () => {
  const analysis = makeAnalysis();

  for (const key of CATEGORY_KEYS) {
    analysis[key] = factorForScore(key, 1, {
      assessmentStatus: 'insufficient_evidence',
      evidenceCode: 'cannot_assess',
      rating: 1,
      confidence: 'low',
    });
  }
  analysis.faceVisibility.faceVisibilityStatus = 'uncertain';

  const result = scoreAnalysis(analysis);

  assert.equal(result.overallScore, null);
  assert.equal(result.assessedCategories, 0);
  assert.ok(
    Object.values(result.categoryBreakdown).every((category) => category.score === null)
  );
  assert.equal(result.verdict.status, 'insufficient_for_profile_review');
  assert.equal(result.scoreCompleteness.provisional, true);
});

test('does not issue a profile-review verdict when a face is not clearly visible', () => {
  const analysis = makeAnalysis([0, 2, 2, 2, 2]);
  analysis.faceVisibility.faceVisibilityStatus = 'not_clearly_visible';

  const result = scoreAnalysis(analysis);

  assert.equal(result.overallScore, 8);
  assert.equal(result.verdict.status, 'insufficient_for_profile_review');
  assert.equal(result.verdict.label, 'Insufficient for profile review');
  assert.equal(result.scoreCompleteness.provisional, true);
});

test('uses configurable verdict thresholds at their boundaries', () => {
  assert.equal(getVerdict(8, 'clearly_visible').label, 'Excellent');
  assert.equal(getVerdict(7.9, 'clearly_visible').label, 'Good');
  assert.equal(getVerdict(6.5, 'clearly_visible').label, 'Good');
  assert.equal(getVerdict(6.4, 'clearly_visible').label, 'Needs Improvement');
  assert.equal(getVerdict(4.5, 'clearly_visible').label, 'Needs Improvement');
  assert.equal(getVerdict(4.4, 'clearly_visible').label, 'Poor');
});

test('generates strengths and improvement areas from assessed scores only', () => {
  const result = scoreAnalysis(makeAnalysis([2, 1, 0, 2, 1]));

  assert.deepEqual(result.strengths.map((item) => item.category), [
    'Face visibility and clarity',
    'Expression and eye visibility',
  ]);
  assert.deepEqual(result.improvementAreas.map((item) => item.category), [
    'Lighting',
    'Image quality',
    'Background and composition',
  ]);
  assert.ok(result.improvementAreas.every((item) => item.reason.length > 0));
});

test('selects only evidence-code suggestions and avoids low-confidence generic advice', () => {
  const analysis = makeAnalysis([2, 0, 1, 2, 0]);
  analysis.backgroundAndComposition.confidence = 'low';
  const scored = scoreAnalysis(analysis);
  const suggestions = generateSuggestions(scored.categoryBreakdown);

  assert.deepEqual(
    suggestions.map((item) => item.category),
    ['Lighting', 'Image quality']
  );
  assert.ok(suggestions.every((item) => item.suggestion.length > 0));
});

test('safety flags do not alter normal quality scores', () => {
  const analysis = makeAnalysis([2, 1, 2, 1, 2]);
  const before = scoreAnalysis(analysis);
  const after = scoreAnalysis({
    ...analysis,
    safetyFlags: [
      {
        category: 'hateful_or_harassing_content',
        evidenceCode: 'hateful_symbol_or_targeted_harassment',
        description: 'A separate moderation flag.',
        confidence: 'high',
      },
    ],
  });

  assert.equal(after.overallScore, before.overallScore);
  assert.deepEqual(after.categoryBreakdown, before.categoryBreakdown);
});
