import { SCORING_CONFIG } from '../config/scoring.config.js';
import { SUGGESTIONS_CONFIG } from '../config/suggestions.config.js';

export function generateSuggestions(categoryBreakdown) {
  const suggestions = [];
  const seen = new Set();

  for (const [key, category] of Object.entries(categoryBreakdown)) {
    if (
      category.status !== 'assessed' ||
      category.score > 1 ||
      category.confidence === 'low'
    ) {
      continue;
    }

    const suggestion = SUGGESTIONS_CONFIG[key]?.[category.evidenceCode];
    if (!suggestion || seen.has(suggestion)) {
      continue;
    }

    seen.add(suggestion);
    suggestions.push({
      category: SCORING_CONFIG.categories[key].label,
      suggestion,
      confidence: category.confidence,
      uncertain: category.uncertain,
    });
  }

  return suggestions;
}
