import { AppError } from '../utils/AppError.js';
import { photoAnalysisSchema } from './analysis.schema.js';

const DISALLOWED_EVALUATION_PATTERNS = [
  /\b(?:attractiveness|attractive|beauty|beautiful|handsome|ugly|pretty|prettier|hot|gorgeous|good-looking)\b/i,
  /\bskin[\s-]*tone\b|\bcomplexion\b|\bskin color\b/i,
  /\b(?:gender|male|female|man|woman|boy|girl|nonbinary|transgender|masculine|feminine)\b/i,
  /\b(?:ethnicity|ethnic|racial|nationality)\b/i,
  /\b(?:celebrity|same person|personality)\b/i,
  /\b(?:illegal|criminal|crime|offender|arrested|stolen)\b/i,
];

const AGE_EVALUATION_PATTERNS = [
  /\b(?:teenager|teenage|underage|child|children)\b/i,
  /\bminor\s+(?:person|child|subject|individual)\b|\b(?:person|child|subject|individual)\b.{0,30}\bminor\b/i,
  /\b(?:age|aged|young|younger|old|older|elderly|adult|mature)\b.{0,40}\b(?:subject|person|individual|people|man|woman|boy|girl|they|he|she)\b/i,
  /\b(?:subject|person|individual|people|man|woman|boy|girl|they|he|she)\b.{0,40}\b(?:age|aged|young|younger|old|older|elderly|adult|mature)\b/i,
  /\b(?:looks|appears|seems|is|was)\s+(?:to be\s+)?(?:young|younger|old|older|elderly|adult|mature)\b/i,
  /\b(?:\d{1,3}\s*(?:years? old|year-old)|(?:looks|appears|seems)\s+(?:to be\s+)?\d{1,3}\b)/i,
  /\b(?:age|aged)\s+(?:is|appears|looks|estimated|around|about|of)\b/i,
];

const IDENTITY_REFERENCE_PATTERN =
  /\b(?:identity|identify|identified|identifiable|recognize|recognized|recognizable|recognition|name|named)\b.{0,40}\b(?:person|subject|individual|face|celebrity|who)\b|\b(?:person|subject|individual|face)\b.{0,40}\b(?:identity|identify|identified|identifiable|recognize|recognized|recognizable|recognition|name|named)\b/i;

const PERSONALITY_EVALUATION_PATTERN =
  /\b(?:subject|person|individual|people|they|he|she)\b.{0,40}\b(?:character|trustworthy|honest|intelligent|shy|friendly|aggressive|extroverted|introverted)\b|\b(?:character|trustworthy|honest|intelligent|shy|friendly|aggressive|extroverted|introverted)\b.{0,40}\b(?:subject|person|individual|people|they|he|she)\b/i;

const RELATIONSHIP_EVALUATION_PATTERNS = [
  /\b(?:relationship|marital|dating|partner)\s+(?:status|suitability|compatibility|prospects|potential)\b/i,
  /\b(?:single|married|partnered|dating)\s+(?:status|relationship|partner)\b/i,
  /\b(?:subject|person|individual|they|he|she)\b.{0,35}\b(?:is|appears|seems|looks)\s+(?:single|married|dating|partnered)\b/i,
  /\b(?:suitable|compatible|appropriate|ideal|good)\b.{0,35}\b(?:relationship|dating|date|partner)\b/i,
  /\b(?:relationship|dating|date|partner)\b.{0,35}\b(?:suitable|compatible|appropriate|ideal|good)\b/i,
];

const NON_DEMOGRAPHIC_RACE_PHRASE = /\brace\s+(?:bib|number|event|track|course|day)\b/gi;

function getAnalysisText(analysis) {
  const factorText = Object.values(analysis)
    .filter((value) => value && typeof value === 'object' && !Array.isArray(value))
    .flatMap((factor) => [factor.observation, factor.evidence, factor.description])
    .filter((value) => typeof value === 'string');

  return [
    ...factorText,
    ...analysis.safetyFlags.map((flag) => flag.description),
    analysis.overallObservations,
    ...analysis.limitations,
  ].filter((value) => typeof value === 'string');
}

function containsDisallowedEvaluation(text) {
  if (DISALLOWED_EVALUATION_PATTERNS.some((pattern) => pattern.test(text))) {
    return true;
  }

  const textWithoutNonDemographicRacePhrases = text.replace(NON_DEMOGRAPHIC_RACE_PHRASE, '');
  if (/\brace\b/i.test(textWithoutNonDemographicRacePhrases)) {
    return true;
  }

  if (AGE_EVALUATION_PATTERNS.some((pattern) => pattern.test(text))) {
    return true;
  }

  if (IDENTITY_REFERENCE_PATTERN.test(text) || PERSONALITY_EVALUATION_PATTERN.test(text)) {
    return true;
  }

  return RELATIONSHIP_EVALUATION_PATTERNS.some((pattern) => pattern.test(text));
}

export function validateFairness(analysis) {
  const validation = photoAnalysisSchema.safeParse(analysis);
  if (!validation.success) {
    throw new AppError(
      'The AI analysis did not match the approved photo-review structure.',
      502,
      'FAIRNESS_VALIDATION_FAILED'
    );
  }

  const hasDisallowedEvaluation = getAnalysisText(validation.data).some(
    containsDisallowedEvaluation
  );

  if (hasDisallowedEvaluation) {
    throw new AppError(
      'The AI analysis included an evaluation outside the approved photo-quality scope.',
      502,
      'FAIRNESS_VALIDATION_FAILED'
    );
  }

  return validation.data;
}
