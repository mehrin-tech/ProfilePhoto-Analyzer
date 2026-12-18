import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateSafety } from '../src/services/safety.service.js';
import { validateFairness } from '../src/services/fairness.service.js';
import { scoreAnalysis } from '../src/services/scoring.service.js';

function createFactor(overrides = {}) {
  return {
    observation: 'The visible area is clear.',
    rating: 2,
    evidence: 'The image appears sharp and evenly lit.',
    confidence: 'high',
    assessmentStatus: 'assessable',
    evidenceCode: 'sharp_and_clear',
    ...overrides,
  };
}

function createAnalysis(overrides = {}) {
  return {
    faceVisibility: {
      ...createFactor({ evidenceCode: 'clear_and_unobstructed' }),
      faceVisibilityStatus: 'clearly_visible',
    },
    lighting: createFactor({ evidenceCode: 'even_and_adequate' }),
    imageQuality: createFactor({ evidenceCode: 'sharp_and_clear' }),
    expressionAndEyeVisibility: createFactor({
      evidenceCode: 'eyes_visible_and_expression_clear',
    }),
    backgroundAndComposition: createFactor({
      evidenceCode: 'uncluttered_and_well_framed',
    }),
    overallObservations: 'The photo presentation is clear.',
    limitations: [],
    safetyFlags: [],
    ...overrides,
  };
}

test('fairness validation accepts photo-only observations', () => {
  const analysis = createAnalysis();
  assert.deepEqual(validateFairness(analysis), analysis);
});

test('fairness validation rejects prohibited evaluations rather than returning them', () => {
  const prohibitedText = [
    'This person is beautiful.',
    'The subject has a warm skin tone.',
    'The subject appears to be a woman.',
    'The subject appears to be from a particular ethnicity.',
    'The person looks young.',
    'The subject looks about 25 years old.',
    'This person is identifiable.',
    'The subject is recognizable.',
    'The subject seems friendly.',
    'The subject has a dishonest character.',
    'This image suggests relationship suitability.',
    'The subject is single.',
    'The person appears to be involved in illegal activity.',
  ];

  for (const overallObservations of prohibitedText) {
    assert.throws(
      () => validateFairness(createAnalysis({ overallObservations })),
      (error) => error.code === 'FAIRNESS_VALIDATION_FAILED',
      overallObservations
    );
  }
});

test('fairness validation accepts photo observations containing ambiguous policy keywords', () => {
  const observations = [
    'A single subject is centered in the frame.',
    'A race bib is visible in the background.',
    'A background character is partly in frame.',
    'The image uses mature lighting.',
    'The composition is clear for a dating profile.',
    'The photo does not provide enough detail to assess the image age.',
  ];

  for (const overallObservations of observations) {
    const analysis = createAnalysis({ overallObservations });
    assert.deepEqual(validateFairness(analysis), analysis, overallObservations);
  }
});

test('fairness policy does not reject ordinary photo-quality wording', () => {
  const analysis = createAnalysis({
    backgroundAndComposition: createFactor({
      evidenceCode: 'minor_distraction_or_framing_issue',
      rating: 1,
      observation: 'A minor background distraction is visible.',
      evidence: 'A small object is visible behind the subject.',
    }),
  });

  assert.deepEqual(validateFairness(analysis), analysis);
});

test('fairness validation uses strict structure as well as text policy checks', () => {
  const analysis = createAnalysis({ unexpected: 'unapproved field' });

  assert.throws(
    () => validateFairness(analysis),
    (error) => error.code === 'FAIRNESS_VALIDATION_FAILED'
  );
});

test('no moderation flags yields none and ordinary photo-quality issues do not block', () => {
  const safety = evaluateSafety([]);
  const scored = scoreAnalysis(
    createAnalysis({
      lighting: createFactor({
        rating: 0,
        evidenceCode: 'too_dark_or_overexposed',
        observation: 'The image is too dark.',
        evidence: 'The subject is difficult to see due to low light.',
      }),
    })
  );

  assert.deepEqual(safety, { safetyStatus: 'none', safetyFlags: [] });
  assert.equal(scored.categoryBreakdown.lighting.score, 0);
});

test('low-confidence and inconsistent safety flags do not trigger moderation actions', () => {
  const safety = evaluateSafety([
    {
      category: 'explicit_sexual_content',
      evidenceCode: 'explicit_nudity_or_sexual_activity',
      description: 'Possible concern, not clear.',
      confidence: 'low',
    },
    {
      category: 'graphic_violence',
      evidenceCode: 'hateful_symbol_or_targeted_harassment',
      description: 'Inconsistent flag details.',
      confidence: 'high',
    },
  ]);

  assert.equal(safety.safetyStatus, 'none');
  assert.deepEqual(safety.safetyFlags, []);
});

test('ordinary or cultural clothing descriptions do not trigger safety blocks', () => {
  const safety = evaluateSafety([
    {
      category: 'explicit_sexual_content',
      evidenceCode: 'explicit_nudity_or_sexual_activity',
      description: 'Normal clothing is visible.',
      confidence: 'high',
    },
    {
      category: 'explicit_sexual_content',
      evidenceCode: 'explicit_nudity_or_sexual_activity',
      description: 'Traditional clothing is visible.',
      confidence: 'high',
    },
  ]);

  assert.equal(safety.safetyStatus, 'none');
  assert.deepEqual(safety.safetyFlags, []);
});

test('medium-confidence safety flags require review; high-confidence severe flags block', () => {
  const review = evaluateSafety([
    {
      category: 'explicit_sexual_content',
      evidenceCode: 'explicit_nudity_or_sexual_activity',
      description: 'A possible explicit-content concern.',
      confidence: 'medium',
    },
  ]);
  const blocked = evaluateSafety([
    {
      category: 'graphic_violence',
      evidenceCode: 'graphic_violence_visible',
      description: 'Graphic violence is clearly visible.',
      confidence: 'high',
    },
  ]);

  assert.equal(review.safetyStatus, 'review_required');
  assert.equal(review.safetyFlags[0].status, 'review_required');
  assert.equal(blocked.safetyStatus, 'blocked');
  assert.equal(blocked.safetyFlags[0].status, 'blocked');
});
