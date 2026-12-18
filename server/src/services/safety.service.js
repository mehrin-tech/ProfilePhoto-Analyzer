const SAFETY_RULES = {
  explicit_sexual_content: {
    evidenceCode: 'explicit_nudity_or_sexual_activity',
    highConfidenceStatus: 'blocked',
    description: 'Explicit sexual content was flagged with high confidence.',
  },
  graphic_violence: {
    evidenceCode: 'graphic_violence_visible',
    highConfidenceStatus: 'blocked',
    description: 'Graphic violence was flagged with high confidence.',
  },
  hateful_or_harassing_content: {
    evidenceCode: 'hateful_symbol_or_targeted_harassment',
    highConfidenceStatus: 'review_required',
    description: 'A hateful symbol or targeted harassment was flagged for review.',
  },
};

const NON_CONCERN_DESCRIPTIONS = [
  /\b(?:normal|ordinary|everyday)\s+(?:clothing|attire)\b/i,
  /\b(?:cultural|traditional)\s+(?:clothing|attire|appearance)\b/i,
  /\bharmless\b/i,
  /\bno\s+(?:explicit|graphic|hateful)\s+(?:content|activity|material)\b/i,
];

export function evaluateSafety(safetyFlags) {
  const reliableFlags = safetyFlags
    .filter((flag) => {
      const rule = SAFETY_RULES[flag.category];
      return (
        rule &&
        rule.evidenceCode === flag.evidenceCode &&
        flag.description.trim().length > 0 &&
        flag.confidence !== 'low' &&
        !NON_CONCERN_DESCRIPTIONS.some((pattern) => pattern.test(flag.description))
      );
    })
    .map((flag) => {
      const rule = SAFETY_RULES[flag.category];
      const status =
        flag.confidence === 'high' ? rule.highConfidenceStatus : 'review_required';

      return {
        category: flag.category,
        status,
        description:
          flag.confidence === 'high'
            ? rule.description
            : 'A possible moderation concern needs human review because confidence is not high.',
      };
    });

  const safetyStatus = reliableFlags.some((flag) => flag.status === 'blocked')
    ? 'blocked'
    : reliableFlags.length > 0
      ? 'review_required'
      : 'none';

  return { safetyStatus, safetyFlags: reliableFlags };
}
