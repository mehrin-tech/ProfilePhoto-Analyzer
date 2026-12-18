export const SCORING_CONFIG = {
  maxScore: 10,
  pointsPerCategory: 2,
  neutralScore: 1,
  methodologyNotice: 'These configurable verdict thresholds are product rules, not scientific measurements.',
  categories: {
    faceVisibility: {
      label: 'Face visibility and clarity',
      criteria: {
        clear_and_unobstructed: {
          score: 2,
          observation: 'The face is clearly visible and unobstructed.',
          explanation: 'Clear, unobstructed visibility supports profile-photo presentation.',
        },
        partially_obscured_or_small: {
          score: 1,
          observation: 'The face is visible but small or partly obscured.',
          explanation: 'The face can be seen, though its size or partial obstruction limits clarity.',
        },
        obscured_or_poorly_framed: {
          score: 0,
          observation: 'The face is obscured or poorly framed.',
          explanation: 'Obstruction or framing makes the face difficult to see clearly.',
        },
        cannot_assess: {
          score: null,
          observation: 'Face visibility could not be reliably assessed.',
          explanation: 'There is not enough visual evidence to score face visibility.',
        },
      },
    },
    lighting: {
      label: 'Lighting',
      criteria: {
        even_and_adequate: {
          score: 2,
          observation: 'Lighting is even and adequate.',
          explanation: 'Even illumination makes the visible subject easier to see.',
        },
        slightly_uneven_or_mixed: {
          score: 1,
          observation: 'Lighting is somewhat uneven or mixed.',
          explanation: 'Uneven or mixed light reduces presentation quality somewhat.',
        },
        too_dark_or_overexposed: {
          score: 0,
          observation: 'The image is too dark or overexposed.',
          explanation: 'Darkness or overexposure makes important image details difficult to see.',
        },
        cannot_assess: {
          score: null,
          observation: 'Lighting could not be reliably assessed.',
          explanation: 'There is not enough visual evidence to score lighting.',
        },
      },
    },
    imageQuality: {
      label: 'Image quality',
      criteria: {
        sharp_and_clear: {
          score: 2,
          observation: 'The image appears sharp and clear.',
          explanation: 'Clear details support a readable profile photo.',
        },
        minor_softness_or_limited_resolution: {
          score: 1,
          observation: 'Some softness or limited resolution is visible.',
          explanation: 'Slight softness or limited resolution reduces detail.',
        },
        significant_blur_or_low_resolution: {
          score: 0,
          observation: 'Significant blur or low resolution is visible.',
          explanation: 'Blur or low resolution makes image details difficult to distinguish.',
        },
        cannot_assess: {
          score: null,
          observation: 'Image quality could not be reliably assessed.',
          explanation: 'There is not enough visual evidence to score image quality.',
        },
      },
    },
    expressionAndEyeVisibility: {
      label: 'Expression and eye visibility',
      criteria: {
        eyes_visible_and_expression_clear: {
          score: 2,
          observation: 'The eyes are visible and the expression is clear.',
          explanation: 'Visible eyes and a readable expression support clear presentation.',
        },
        eyes_partly_obscured_or_expression_unclear: {
          score: 1,
          observation: 'The eyes are partly obscured or the expression is unclear.',
          explanation: 'Partial visibility makes the expression harder to read.',
        },
        eyes_not_visible_or_expression_unreadable: {
          score: 0,
          observation: 'The eyes are not visible or the expression cannot be read.',
          explanation: 'The eyes or expression are not clearly visible in the image.',
        },
        cannot_assess: {
          score: null,
          observation: 'Eye visibility and expression could not be reliably assessed.',
          explanation: 'There is not enough visual evidence to score this factor.',
        },
      },
    },
    backgroundAndComposition: {
      label: 'Background and composition',
      criteria: {
        uncluttered_and_well_framed: {
          score: 2,
          observation: 'The background is uncluttered and the image is well framed.',
          explanation: 'A clear background and balanced framing keep attention on the subject.',
        },
        minor_distraction_or_framing_issue: {
          score: 1,
          observation: 'There is a minor background distraction or framing issue.',
          explanation: 'A small distraction or framing issue slightly reduces clarity.',
        },
        distracting_background_or_poor_framing: {
          score: 0,
          observation: 'The background is distracting or the framing is poor.',
          explanation: 'The background or framing competes with the subject.',
        },
        cannot_assess: {
          score: null,
          observation: 'Background and composition could not be reliably assessed.',
          explanation: 'There is not enough visual evidence to score this factor.',
        },
      },
    },
  },
  verdictThresholds: [
    { minimum: 8, label: 'Excellent', description: 'Strong presentation across the assessed factors.' },
    { minimum: 6.5, label: 'Good', description: 'Generally clear presentation with some room to improve.' },
    {
      minimum: 4.5,
      label: 'Needs Improvement',
      description: 'Several presentation factors could be improved.',
    },
    { minimum: 0, label: 'Poor', description: 'The assessed factors show substantial presentation issues.' },
  ],
};
