import type { Candidate, FactorKey, FactorScores, Weights, TurnoutScenario } from '../types/candidate';

export interface ClaudeRequest {
  candidateName: string;
  constituency: string;
  scores: FactorScores;
}

const FACTOR_KEYS: FactorKey[] = [
  'incumbency',
  'partyStrength',
  'pastWork',
  'personalBase',
  'religiousCasteBloc',
  'digitalSentiment',
];

/**
 * Composite_Score = Σ (score_i × weight_i / 100)
 */
export function computeCompositeScore(scores: FactorScores, weights: Weights): number {
  return FACTOR_KEYS.reduce((sum, key) => sum + (scores[key] * weights[key]) / 100, 0);
}

/**
 * PoW using log-sum-exp trick to prevent overflow on 0–100 score range.
 * Applies turnout-based modifiers and k=0.08 for calibrated distributions.
 * Returns { pow, confidenceMargin } where pow values sum to 100.
 */
export function computePoW(
  compositeScores: number[],
  scenario: TurnoutScenario,
  candidates?: Candidate[],
): { pow: number[]; confidenceMargin: number } {
  if (compositeScores.length === 0) return { pow: [], confidenceMargin: 0 };
  if (compositeScores.length === 1) return { pow: [100], confidenceMargin: 0 };

  // Turnout modifier shifts scores based on incumbency advantage/disadvantage
  const modifiedScores = compositeScores.map((s, i) => {
    const isIncumbent = candidates?.[i]?.isIncumbent ?? false;
    if (scenario === 'low')  return s + (isIncumbent ? -5 : 2);
    if (scenario === 'high') return s + (isIncumbent ? 3 : -1);
    return s; // base
  });

  // Log-sum-exp trick: subtract max before exponentiation to prevent Infinity
  const k = 0.08; // calibrated sharpness — prevents winner-takes-all at k=0.12
  const maxScore = Math.max(...modifiedScores);
  const exps = modifiedScores.map((s) => Math.exp((s - maxScore) * k));
  const sumExps = exps.reduce((a, b) => a + b, 0);
  const pow = exps.map((e) => Math.round((e / sumExps) * 1000) / 10);

  // Confidence margin based on score variance (higher spread = less certainty)
  const mean = compositeScores.reduce((a, b) => a + b, 0) / compositeScores.length;
  const variance = compositeScores.reduce((acc, s) => acc + Math.pow(s - mean, 2), 0) / compositeScores.length;
  const confidenceMargin = Math.round(Math.max(3, Math.min(12, Math.sqrt(variance) * 0.4)));

  return { pow, confidenceMargin };
}

/**
 * Returns true if weights sum to 100 within ±0.01.
 */
export function weightsAreValid(weights: Weights): boolean {
  const sum = FACTOR_KEYS.reduce((acc, key) => acc + weights[key], 0);
  return Math.abs(sum - 100) <= 0.01;
}

/**
 * Returns cell color based on score range:
 * 0–40 → 'red', 41–70 → 'yellow', 71–100 → 'green'
 */
export function getCellColor(score: number): 'red' | 'yellow' | 'green' {
  if (score <= 40) return 'red';
  if (score <= 70) return 'yellow';
  return 'green';
}
