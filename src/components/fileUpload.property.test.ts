// CSV round-trip preserves candidate data

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import Papa from 'papaparse';
import { v4 as uuidv4 } from 'uuid';
import type { Candidate, FactorScores } from '../types/candidate';

// ---------------------------------------------------------------------------
// Replicated CSV parsing logic from FileUpload.tsx (pure functions only)
// ---------------------------------------------------------------------------

const SCORE_FIELDS: (keyof FactorScores)[] = [
  'incumbency',
  'partyStrength',
  'pastWork',
  'personalBase',
  'religiousCasteBloc',
  'digitalSentiment',
];

const REQUIRED_CSV_HEADERS = ['name', 'party', 'isIncumbent', ...SCORE_FIELDS];

interface ParsedRow {
  name?: unknown;
  party?: unknown;
  isIncumbent?: unknown;
  incumbency?: unknown;
  partyStrength?: unknown;
  pastWork?: unknown;
  personalBase?: unknown;
  religiousCasteBloc?: unknown;
  digitalSentiment?: unknown;
  [key: string]: unknown;
}

function parseIsIncumbent(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  const s = String(value).trim().toLowerCase();
  if (s === 'true' || s === '1') return true;
  if (s === 'false' || s === '0') return false;
  throw new Error(`Invalid isIncumbent value: "${value}"`);
}

function isValidScore(value: unknown): value is number {
  const n = Number(value);
  return !isNaN(n) && n >= 0 && n <= 100;
}

function rowToCandidate(row: ParsedRow, index: number): Candidate {
  const rowNum = index + 1;

  const name = String(row.name ?? '').trim();
  if (!name) throw new Error(`Row ${rowNum}: missing "name"`);

  const party = String(row.party ?? '').trim();
  if (!party) throw new Error(`Row ${rowNum}: missing "party"`);

  let isIncumbent: boolean;
  try {
    isIncumbent = parseIsIncumbent(row.isIncumbent);
  } catch {
    throw new Error(`Row ${rowNum}: invalid "isIncumbent"`);
  }

  const scores: Partial<FactorScores> = {};
  for (const field of SCORE_FIELDS) {
    const raw = row[field];
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      throw new Error(`Row ${rowNum}: missing score field "${field}"`);
    }
    if (!isValidScore(raw)) {
      throw new Error(`Row ${rowNum}: "${field}" must be 0–100`);
    }
    scores[field] = Number(raw);
  }

  return {
    id: uuidv4(),
    name,
    party,
    isIncumbent,
    scores: scores as FactorScores,
  };
}

function parseCsv(text: string): Candidate[] {
  const result = Papa.parse<ParsedRow>(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });

  if (result.errors.length > 0) {
    const msg = result.errors.map((e) => e.message).join('; ');
    throw new Error(`CSV parse error: ${msg}`);
  }

  const headers = result.meta.fields ?? [];
  const missingHeaders = REQUIRED_CSV_HEADERS.filter((h) => !headers.includes(h));
  if (missingHeaders.length > 0) {
    throw new Error(`CSV is missing required columns: ${missingHeaders.join(', ')}`);
  }

  return result.data.map((row, i) => rowToCandidate(row, i));
}

// ---------------------------------------------------------------------------
// CSV serializer: Candidate[] → CSV string
// ---------------------------------------------------------------------------

function serializeToCsv(candidates: Candidate[]): string {
  const header = REQUIRED_CSV_HEADERS.join(',');
  const rows = candidates.map((c) => {
    const fields = [
      c.name,
      c.party,
      c.isIncumbent ? 'true' : 'false',
      c.scores.incumbency,
      c.scores.partyStrength,
      c.scores.pastWork,
      c.scores.personalBase,
      c.scores.religiousCasteBloc,
      c.scores.digitalSentiment,
    ];
    // Wrap fields containing commas or quotes in double-quotes
    return fields
      .map((f) => {
        const s = String(f);
        return s.includes(',') || s.includes('"') || s.includes('\n')
          ? `"${s.replace(/"/g, '""')}"`
          : s;
      })
      .join(',');
  });
  return [header, ...rows].join('\n');
}

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

/** Non-empty string that is already trimmed and safe for CSV (no commas, quotes, newlines). */
const safeStringArb = fc
  .string({ minLength: 1, maxLength: 30 })
  .filter(
    (s) =>
      s.trim() === s &&          // no leading/trailing whitespace (parser trims)
      s.trim().length > 0 &&
      !s.includes(',') &&
      !s.includes('"') &&
      !s.includes('\n'),
  );

const factorScoresArb: fc.Arbitrary<FactorScores> = fc.record({
  incumbency: fc.integer({ min: 0, max: 100 }),
  partyStrength: fc.integer({ min: 0, max: 100 }),
  pastWork: fc.integer({ min: 0, max: 100 }),
  personalBase: fc.integer({ min: 0, max: 100 }),
  religiousCasteBloc: fc.integer({ min: 0, max: 100 }),
  digitalSentiment: fc.integer({ min: 0, max: 100 }),
});

const candidateArb: fc.Arbitrary<Candidate> = fc.record({
  id: fc.uuid(),
  name: safeStringArb,
  party: safeStringArb,
  isIncumbent: fc.boolean(),
  scores: factorScoresArb,
});

/** Array of 2–4 Candidate objects. */
const candidateArrayArb: fc.Arbitrary<Candidate[]> = fc
  .integer({ min: 2, max: 4 })
  .chain((len) =>
    fc.array(candidateArb, { minLength: len, maxLength: len }),
  );

// ---------------------------------------------------------------------------
// Property 7
// ---------------------------------------------------------------------------

describe('CSV round-trip preserves candidate data', () => {
  /**
   * For any valid array of 2–4 Candidate records, serializing to CSV and
   * parsing back SHALL produce records with identical field values.
   * IDs are regenerated on parse and are excluded from comparison.
   */
  it('parsed candidates have identical name, party, isIncumbent, and all 6 factor scores', () => {
    fc.assert(
      fc.property(candidateArrayArb, (candidates) => {
        const csv = serializeToCsv(candidates);
        const parsed = parseCsv(csv);

        expect(parsed).toHaveLength(candidates.length);

        for (let i = 0; i < candidates.length; i++) {
          const original = candidates[i];
          const result = parsed[i];

          expect(result.name).toBe(original.name);
          expect(result.party).toBe(original.party);
          expect(result.isIncumbent).toBe(original.isIncumbent);

          for (const field of SCORE_FIELDS) {
            expect(result.scores[field]).toBe(original.scores[field]);
          }
        }
      }),
      { numRuns: 100 },
    );
  });
});
