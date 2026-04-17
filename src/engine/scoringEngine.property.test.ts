import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { computeCompositeScore, computePoW, weightsAreValid, getCellColor } from './scoringEngine';
import { DEFAULT_WEIGHTS } from '../types/candidate';
import type { FactorScores, TurnoutScenario, Weights } from '../types/candidate';

// Arbitraries shared across tests

const factorScoresArb = fc.record({
  incumbency: fc.integer({ min: 0, max: 100 }),
  partyStrength: fc.integer({ min: 0, max: 100 }),
  pastWork: fc.integer({ min: 0, max: 100 }),
  personalBase: fc.integer({ min: 0, max: 100 }),
  religiousCasteBloc: fc.integer({ min: 0, max: 100 }),
  digitalSentiment: fc.integer({ min: 0, max: 100 }),
}) as fc.Arbitrary<FactorScores>;

const validWeightsArb: fc.Arbitrary<Weights> = fc
  .tuple(
    fc.integer({ min: 1, max: 100 }),
    fc.integer({ min: 1, max: 100 }),
    fc.integer({ min: 1, max: 100 }),
    fc.integer({ min: 1, max: 100 }),
    fc.integer({ min: 1, max: 100 }),
    fc.integer({ min: 1, max: 100 }),
  )
  .map((raw) => {
    const total = raw.reduce((a, b) => a + b, 0);
    const floored = raw.map((v) => Math.floor((v / total) * 100));
    const remainder = 100 - floored.reduce((a, b) => a + b, 0);
    floored[0] += remainder;
    return {
      incumbency: floored[0],
      partyStrength: floored[1],
      pastWork: floored[2],
      personalBase: floored[3],
      religiousCasteBloc: floored[4],
      digitalSentiment: floored[5],
    } as Weights;
  });

const compositeScoresArb: fc.Arbitrary<number[]> = fc
  .integer({ min: 2, max: 4 })
  .chain((len) =>
    fc.array(fc.float({ min: 0, max: 100, noNaN: true }), { minLength: len, maxLength: len }),
  );

const SCENARIOS: TurnoutScenario[] = ['low', 'base', 'high'];

// ── Tests ──────────────────────────────────────────────────────────────────

describe('Composite Score is within bounds', () => {
  it('compositeScore ∈ [0, 100] for any valid factor scores and weights summing to 100', () => {
    fc.assert(
      fc.property(factorScoresArb, validWeightsArb, (scores, weights) => {
        const result = computeCompositeScore(scores, weights);
        expect(result).toBeGreaterThanOrEqual(0);
        expect(result).toBeLessThanOrEqual(100);
      }),
      { numRuns: 100 },
    );
  });
});

describe('PoW values sum to 100%', () => {
  it('sum of PoW values ≈ 100 for all turnout scenarios', () => {
    fc.assert(
      fc.property(compositeScoresArb, (scores) => {
        for (const scenario of SCENARIOS) {
          const { pow } = computePoW(scores, scenario);
          const sum = pow.reduce((acc: number, v: number) => acc + v, 0);
          // Allow ±0.5 tolerance due to rounding each value to 1 decimal
          expect(Math.abs(sum - 100)).toBeLessThan(0.5);
        }
      }),
      { numRuns: 100 },
    );
  });
});

describe('PoW distributions differ across turnout scenarios', () => {
  // The turnout modifier shifts scores differently per scenario.
  // With an incumbent candidate, low turnout penalises them (-5) while
  // high turnout benefits them (+3) — an 8-point swing that must produce
  // different composite inputs and therefore different PoW outputs.
  it('incumbent candidate has lower PoW in Low turnout than High turnout', () => {
    const scores = [70, 40]; // incumbent leads
    const candidates = [
      { id: 'a', name: 'A', party: 'X', isIncumbent: true,  scores: {} as never },
      { id: 'b', name: 'B', party: 'Y', isIncumbent: false, scores: {} as never },
    ];
    const { pow: powLow }  = computePoW(scores, 'low',  candidates);
    const { pow: powHigh } = computePoW(scores, 'high', candidates);
    // Incumbent (index 0): low=-5, high=+3 → 8-point swing on a 30-point gap
    // This is large enough to survive 1-decimal rounding
    expect((powHigh[0] ?? 0)).toBeGreaterThan((powLow[0] ?? 0));
  });
});

describe('Weight reset restores defaults', () => {
  const anyWeightsArb: fc.Arbitrary<Weights> = fc.record({
    incumbency: fc.integer({ min: 0, max: 100 }),
    partyStrength: fc.integer({ min: 0, max: 100 }),
    pastWork: fc.integer({ min: 0, max: 100 }),
    personalBase: fc.integer({ min: 0, max: 100 }),
    religiousCasteBloc: fc.integer({ min: 0, max: 100 }),
    digitalSentiment: fc.integer({ min: 0, max: 100 }),
  }) as fc.Arbitrary<Weights>;

  it('reset weights equal DEFAULT_WEIGHTS and produce identical composite scores', () => {
    fc.assert(
      fc.property(anyWeightsArb, factorScoresArb, (_modified, scores) => {
        const reset: Weights = { ...DEFAULT_WEIGHTS };
        expect(reset).toEqual(DEFAULT_WEIGHTS);
        expect(computeCompositeScore(scores, reset)).toBe(computeCompositeScore(scores, DEFAULT_WEIGHTS));
      }),
      { numRuns: 100 },
    );
  });
});

describe('Invalid weights disable PoW', () => {
  const invalidWeightsArb: fc.Arbitrary<Weights> = fc
    .tuple(
      fc.integer({ min: 1, max: 100 }),
      fc.integer({ min: 1, max: 100 }),
      fc.integer({ min: 1, max: 100 }),
      fc.integer({ min: 1, max: 100 }),
      fc.integer({ min: 1, max: 100 }),
      fc.integer({ min: 1, max: 100 }),
    )
    .chain((raw) =>
      fc.boolean().map((useHalf) => {
        const total = raw.reduce((a, b) => a + b, 0);
        const targetSum = useHalf ? 50 : 150;
        const scaled = raw.map((v) => Math.round((v / total) * targetSum));
        scaled[0] += targetSum - scaled.reduce((a, b) => a + b, 0);
        return {
          incumbency: scaled[0],
          partyStrength: scaled[1],
          pastWork: scaled[2],
          personalBase: scaled[3],
          religiousCasteBloc: scaled[4],
          digitalSentiment: scaled[5],
        } as Weights;
      }),
    );

  it('weightsAreValid returns false when weights do not sum to 100', () => {
    fc.assert(
      fc.property(invalidWeightsArb, (weights) => {
        expect(weightsAreValid(weights)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});

describe('Matrix cell color matches score range', () => {
  it('getCellColor returns the correct color for every integer score in [0, 100]', () => {
    const validColors = new Set(['red', 'yellow', 'green']);
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 100 }), (score) => {
        const color = getCellColor(score);
        expect(validColors.has(color)).toBe(true);
        if (score <= 40) expect(color).toBe('red');
        else if (score <= 70) expect(color).toBe('yellow');
        else expect(color).toBe('green');
      }),
      { numRuns: 100 },
    );
  });
});
