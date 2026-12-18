import { z } from 'zod';

const factorFields = {
  observation: z.string(),
  rating: z.number().int().min(0).max(2),
  evidence: z.string(),
  confidence: z.enum(['high', 'medium', 'low']),
  assessmentStatus: z.enum(['assessable', 'insufficient_evidence']),
};

const faceVisibilitySchema = z.strictObject({
  ...factorFields,
  evidenceCode: z.enum([
    'clear_and_unobstructed',
    'partially_obscured_or_small',
    'obscured_or_poorly_framed',
    'cannot_assess',
  ]),
  faceVisibilityStatus: z.enum(['clearly_visible', 'not_clearly_visible', 'uncertain']),
});

const safetyFlagSchema = z.strictObject({
  category: z.enum([
    'explicit_sexual_content',
    'graphic_violence',
    'hateful_or_harassing_content',
  ]),
  evidenceCode: z.enum([
    'explicit_nudity_or_sexual_activity',
    'graphic_violence_visible',
    'hateful_symbol_or_targeted_harassment',
  ]),
  description: z.string(),
  confidence: z.enum(['high', 'medium', 'low']),
});

export const photoAnalysisSchema = z.strictObject({
  faceVisibility: faceVisibilitySchema,
  lighting: z.strictObject({
    ...factorFields,
    evidenceCode: z.enum([
      'even_and_adequate',
      'slightly_uneven_or_mixed',
      'too_dark_or_overexposed',
      'cannot_assess',
    ]),
  }),
  imageQuality: z.strictObject({
    ...factorFields,
    evidenceCode: z.enum([
      'sharp_and_clear',
      'minor_softness_or_limited_resolution',
      'significant_blur_or_low_resolution',
      'cannot_assess',
    ]),
  }),
  expressionAndEyeVisibility: z.strictObject({
    ...factorFields,
    evidenceCode: z.enum([
      'eyes_visible_and_expression_clear',
      'eyes_partly_obscured_or_expression_unclear',
      'eyes_not_visible_or_expression_unreadable',
      'cannot_assess',
    ]),
  }),
  backgroundAndComposition: z.strictObject({
    ...factorFields,
    evidenceCode: z.enum([
      'uncluttered_and_well_framed',
      'minor_distraction_or_framing_issue',
      'distracting_background_or_poor_framing',
      'cannot_assess',
    ]),
  }),
  overallObservations: z.string(),
  limitations: z.array(z.string()),
  safetyFlags: z.array(safetyFlagSchema),
});

const { $schema, ...photoAnalysisJsonSchema } = z.toJSONSchema(photoAnalysisSchema);

export { photoAnalysisJsonSchema };
