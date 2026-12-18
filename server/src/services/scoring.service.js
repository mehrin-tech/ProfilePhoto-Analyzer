import { SCORING_CONFIG } from '../config/scoring.config.js';

const FACTOR_KEYS = Object.keys(SCORING_CONFIG.categories);

function insufficientCategory(confidence) {
  return {
    score: null,
    status: 'insufficient_evidence',
    confidence,
    uncertain: true,
    evidenceCode: null,
    observation: 'This factor could not be reliably assessed.',
    explanation: 'No score is assigned when validated evidence is missing or inconsistent.',
  };
}

function scoreCategory(categoryKey, factor, faceVisibilityStatus) {
  const categoryConfig = SCORING_CONFIG.categories[categoryKey];
  const criterion = categoryConfig.criteria[factor.evidenceCode];
  const hasTextEvidence =
    factor.observation.trim().length > 0 && factor.evidence.trim().length > 0;
  const faceStatusConflicts =
    categoryKey === 'faceVisibility' &&
    faceVisibilityStatus !== 'clearly_visible' &&
    criterion?.score === SCORING_CONFIG.pointsPerCategory;

  if (
    factor.assessmentStatus !== 'assessable' ||
    !criterion ||
    criterion.score === null ||
    !hasTextEvidence ||
    factor.rating !== criterion.score ||
    faceStatusConflicts
  ) {
    return insufficientCategory(factor.confidence);
  }

  if (factor.confidence === 'low') {
    return {
      score: SCORING_CONFIG.neutralScore,
      status: 'assessed_with_low_confidence',
      confidence: factor.confidence,
      uncertain: true,
      evidenceCode: factor.evidenceCode,
      observation: criterion.observation,
      explanation: 'A neutral score is used so low-confidence evidence cannot reward or penalize this factor.',
    };
  }

  return {
    score: criterion.score,
    status: 'assessed',
    confidence: factor.confidence,
    uncertain: factor.confidence === 'medium',
    evidenceCode: factor.evidenceCode,
    observation: criterion.observation,
    explanation:
      factor.confidence === 'medium'
        ? 'The category-specific evidence code and rating agree; medium confidence is marked as uncertain.'
        : criterion.explanation,
  };
}

function roundToOneDecimal(value) {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function getVerdict(score, faceVisibilityStatus, provisional = false) {
  if (faceVisibilityStatus !== 'clearly_visible') {
    return {
      status: 'insufficient_for_profile_review',
      label: 'Insufficient for profile review',
      description: 'A clearly visible face was not confirmed, so a profile-review verdict is unavailable.',
    };
  }

  if (score === null) {
    return {
      status: 'insufficient_evidence',
      label: 'Insufficient evidence',
      description: 'There is not enough reliable evidence to provide a photo-quality verdict.',
    };
  }

  const threshold = SCORING_CONFIG.verdictThresholds.find((item) => score >= item.minimum);

  return {
    status: provisional ? 'provisional' : 'rated',
    label: threshold.label,
    description: threshold.description,
  };
}

function createScoreCompleteness(categoryBreakdown, faceVisibilityStatus, provisional) {
  const excludedCategories = FACTOR_KEYS.filter(
    (key) => categoryBreakdown[key].status === 'insufficient_evidence'
  ).map((key) => SCORING_CONFIG.categories[key].label);
  const uncertainCategories = FACTOR_KEYS.filter(
    (key) => categoryBreakdown[key].uncertain
  ).map((key) => SCORING_CONFIG.categories[key].label);
  let explanation;

  if (excludedCategories.length > 0) {
    explanation = `${FACTOR_KEYS.length - excludedCategories.length} of ${FACTOR_KEYS.length} categories were assessed. The score is normalized from the available categories and is provisional.`;
  } else if (uncertainCategories.length > 0) {
    explanation = 'All categories were assessed, but one or more rely on medium- or low-confidence evidence; the score is provisional.';
  } else {
    explanation = 'All five categories were assessed using high-confidence evidence.';
  }

  if (faceVisibilityStatus !== 'clearly_visible') {
    explanation += ' A clearly visible face was not confirmed, so the profile-review verdict is withheld.';
  }

  return {
    status: provisional ? 'provisional' : 'complete',
    provisional,
    assessed: FACTOR_KEYS.length - excludedCategories.length,
    total: FACTOR_KEYS.length,
    excludedCategories,
    uncertainCategories,
    methodologyNotice: SCORING_CONFIG.methodologyNotice,
    calculation: excludedCategories.length > 0
      ? 'average_of_assessed_categories_normalized_to_10'
      : 'sum_of_five_category_scores',
    explanation,
  };
}

export function scoreAnalysis(analysis) {
  const categoryBreakdown = Object.fromEntries(
    FACTOR_KEYS.map((key) => [
      key,
      scoreCategory(key, analysis[key], analysis.faceVisibility.faceVisibilityStatus),
    ])
  );
  const assessed = Object.values(categoryBreakdown).filter((category) => category.score !== null);
  const assessedCategories = assessed.length;
  const scoreSum = assessed.reduce((sum, category) => sum + category.score, 0);
  const overallScore =
    assessedCategories === 0
      ? null
      : roundToOneDecimal(
          assessedCategories === FACTOR_KEYS.length
            ? scoreSum
            : (scoreSum / assessedCategories) * SCORING_CONFIG.maxScore / SCORING_CONFIG.pointsPerCategory
        );
  const hasUncertainty = Object.values(categoryBreakdown).some((category) => category.uncertain);
  const provisional =
    assessedCategories < FACTOR_KEYS.length ||
    hasUncertainty ||
    analysis.faceVisibility.faceVisibilityStatus !== 'clearly_visible';
  const verdict = getVerdict(
    overallScore,
    analysis.faceVisibility.faceVisibilityStatus,
    provisional
  );
  const strengths = [];
  const improvementAreas = [];

  for (const key of FACTOR_KEYS) {
    const category = categoryBreakdown[key];
    if (category.status !== 'assessed' || category.score === null) {
      continue;
    }

    const result = {
      category: SCORING_CONFIG.categories[key].label,
      score: category.score,
      reason: SCORING_CONFIG.categories[key].criteria[category.evidenceCode].explanation,
      confidence: category.confidence,
      uncertain: category.uncertain,
    };

    if (category.score === SCORING_CONFIG.pointsPerCategory) {
      strengths.push(result);
    } else {
      improvementAreas.push(result);
    }
  }

  return {
    overallScore,
    verdict,
    scoreCompleteness: createScoreCompleteness(
      categoryBreakdown,
      analysis.faceVisibility.faceVisibilityStatus,
      provisional
    ),
    assessedCategories,
    categoryBreakdown,
    strengths,
    improvementAreas,
  };
}
