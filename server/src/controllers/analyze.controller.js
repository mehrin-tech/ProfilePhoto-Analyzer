import { AppError } from '../utils/AppError.js';
import { analyzeImageWithGemini } from '../services/gemini.service.js';
import { photoAnalysisSchema } from '../services/analysis.schema.js';
import { scoreAnalysis } from '../services/scoring.service.js';
import { validateFairness } from '../services/fairness.service.js';
import { evaluateSafety } from '../services/safety.service.js';
import { generateSuggestions } from '../services/suggestions.service.js';

function createLimitations(scoring, safetyStatus) {
  const limitations = scoring.scoreCompleteness.excludedCategories.map(
    (category) => `${category} could not be scored because its visual evidence was insufficient or inconsistent.`
  );

  for (const category of Object.values(scoring.categoryBreakdown)) {
    if (category.status === 'assessed_with_low_confidence') {
      limitations.push(
        `${category.observation} A neutral score was used because confidence was low.`
      );
    } else if (category.confidence === 'medium' && category.uncertain) {
      limitations.push(`${category.observation} This category is marked uncertain.`);
    }
  }

  if (scoring.verdict.status === 'insufficient_for_profile_review') {
    limitations.push(
      'A clearly visible face was not confirmed, so the profile-review verdict is withheld.'
    );
  }

  if (safetyStatus !== 'none') {
    limitations.push('Moderation status is separate from photo-quality scoring.');
  }

  return limitations;
}

export async function analyzeImage(req, res, next) {
  try {
    req.analysisStage = 'gemini_request';
    const result = await analyzeImageWithGemini(req.file.buffer, req.file.detectedMimeType);
    req.analysisStage = 'gemini_response_validation';
    const validation = photoAnalysisSchema.safeParse(result);

    if (!validation.success) {
      return next(
        new AppError(
          'Gemini returned an invalid analysis response. Please try again.',
          502,
          'GEMINI_INVALID_RESPONSE'
        )
      );
    }

    req.analysisStage = 'fairness_validation';
    const analysis = validateFairness(validation.data);
    req.analysisStage = 'safety_evaluation';
    const safety = evaluateSafety(analysis.safetyFlags);
    req.analysisStage = 'scoring';
    const scoring = scoreAnalysis(analysis);
    const suggestions = generateSuggestions(scoring.categoryBreakdown);

    req.analysisStage = 'response_serialization';
    return res.status(200).json({
      success: true,
      message: 'Photo analyzed successfully',
      data: {
        overallScore: scoring.overallScore,
        verdict: scoring.verdict,
        scoreCompleteness: scoring.scoreCompleteness,
        assessedCategories: scoring.assessedCategories,
        categoryBreakdown: scoring.categoryBreakdown,
        strengths: scoring.strengths,
        improvementAreas: scoring.improvementAreas,
        suggestions,
        safetyStatus: safety.safetyStatus,
        safetyFlags: safety.safetyFlags,
        limitations: createLimitations(scoring, safety.safetyStatus),
      },
    });
  } catch (err) {
    return next(err);
  }
}
