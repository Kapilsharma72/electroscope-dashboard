import { useState } from 'react';
import type { Candidate, CompositeResult, FactorKey } from '../types/candidate';

interface HeadToHeadProps {
  candidates: Candidate[];
  scores: CompositeResult[];
  powResults: Array<{ candidateId: string; pow: Record<string, number> }>;
  scenario: string;
}

const FACTOR_KEYS: FactorKey[] = [
  'incumbency', 'partyStrength', 'pastWork',
  'personalBase', 'religiousCasteBloc', 'digitalSentiment',
];
const FACTOR_LABELS: Record<FactorKey, string> = {
  incumbency: 'Incumbency',
  partyStrength: 'Party Strength',
  pastWork: 'Past Work',
  personalBase: 'Personal Base',
  religiousCasteBloc: 'Religious / Caste Bloc',
  digitalSentiment: 'Digital Sentiment',
};

const COLOR_A = '#3B82F6';
const COLOR_B = '#F97316';

export default function HeadToHead({ candidates, scores, powResults, scenario }: HeadToHeadProps) {
  const [idxA, setIdxA] = useState(0);
  const [idxB, setIdxB] = useState(Math.min(1, candidates.length - 1));

  if (candidates.length < 2) {
    return (
      <div className="p-6 text-center text-gray-500 dark:text-gray-400 text-sm">
        Add at least 2 candidates to use Head-to-Head comparison.
      </div>
    );
  }

  const candA = candidates[idxA];
  const candB = candidates[idxB];
  if (!candA || !candB) return null;

  const compositeA = scores.find((s) => s.candidateId === candA.id)?.compositeScore ?? 0;
  const compositeB = scores.find((s) => s.candidateId === candB.id)?.compositeScore ?? 0;
  const powA = powResults.find((r) => r.candidateId === candA.id)?.pow[scenario] ?? 0;
  const powB = powResults.find((r) => r.candidateId === candB.id)?.pow[scenario] ?? 0;

  const factorWinsA = FACTOR_KEYS.filter((k) => (candA.scores[k] ?? 0) > (candB.scores[k] ?? 0)).length;
  const factorWinsB = FACTOR_KEYS.filter((k) => (candB.scores[k] ?? 0) > (candA.scores[k] ?? 0)).length;

  const overallWinner = compositeA >= compositeB ? candA : candB;
  const loser = compositeA >= compositeB ? candB : candA;
  const winnerComposite = Math.max(compositeA, compositeB);
  const loserComposite = Math.min(compositeA, compositeB);

  // Find A's weakest factor relative to B
  const weakestFactorForA = FACTOR_KEYS.reduce((worst, k) =>
    (candA.scores[k] - candB.scores[k]) < (candA.scores[worst] - candB.scores[worst]) ? k : worst,
    FACTOR_KEYS[0]!,
  );

  const keyInsight = `${overallWinner.name} commands a decisive advantage with a composite score of ${winnerComposite.toFixed(1)} vs ${loserComposite.toFixed(1)}, winning ${overallWinner === candA ? factorWinsA : factorWinsB} of ${FACTOR_KEYS.length} factors. ${loser.name}'s only path to overturn this deficit is through ${FACTOR_LABELS[weakestFactorForA]} consolidation, where they trail by ${Math.abs(candA.scores[weakestFactorForA] - candB.scores[weakestFactorForA])} points and have the most room to grow.`;

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Candidate selector */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Compare:</label>
          <select
            value={idxA}
            onChange={(e) => setIdxA(Number(e.target.value))}
            className="text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {candidates.map((c, i) => (
              <option key={c.id} value={i} disabled={i === idxB}>{c.name}</option>
            ))}
          </select>
        </div>
        <span className="text-lg font-bold text-gray-400 dark:text-gray-500">vs</span>
        <div className="flex items-center gap-2">
          <select
            value={idxB}
            onChange={(e) => setIdxB(Number(e.target.value))}
            className="text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            {candidates.map((c, i) => (
              <option key={c.id} value={i} disabled={i === idxA}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Face-off header */}
      <div className="grid grid-cols-3 gap-4 items-center">
        <div className="text-center p-4 rounded-xl" style={{ backgroundColor: `${COLOR_A}15`, border: `1px solid ${COLOR_A}40` }}>
          <div className="w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center text-xl font-bold text-white" style={{ backgroundColor: COLOR_A }}>
            {candA.name[0]}
          </div>
          <p className="font-bold text-gray-900 dark:text-white text-sm">{candA.name}</p>
          <span className="text-xs px-2 py-0.5 rounded-full text-white mt-1 inline-block" style={{ backgroundColor: COLOR_A }}>
            {candA.party}
          </span>
        </div>
        <div className="text-center">
          <span className="text-2xl font-black text-gray-300 dark:text-gray-600">VS</span>
        </div>
        <div className="text-center p-4 rounded-xl" style={{ backgroundColor: `${COLOR_B}15`, border: `1px solid ${COLOR_B}40` }}>
          <div className="w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center text-xl font-bold text-white" style={{ backgroundColor: COLOR_B }}>
            {candB.name[0]}
          </div>
          <p className="font-bold text-gray-900 dark:text-white text-sm">{candB.name}</p>
          <span className="text-xs px-2 py-0.5 rounded-full text-white mt-1 inline-block" style={{ backgroundColor: COLOR_B }}>
            {candB.party}
          </span>
        </div>
      </div>

      {/* Factor-by-factor battle table */}
      <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-3 bg-gray-100 dark:bg-gray-800 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          <span className="text-center" style={{ color: COLOR_A }}>{candA.name.split(' ')[0]}</span>
          <span className="text-center">Factor</span>
          <span className="text-center" style={{ color: COLOR_B }}>{candB.name.split(' ')[0]}</span>
        </div>
        {FACTOR_KEYS.map((key) => {
          const scoreA = candA.scores[key] ?? 0;
          const scoreB = candB.scores[key] ?? 0;
          const aWins = scoreA > scoreB;
          const bWins = scoreB > scoreA;
          const diff = Math.abs(scoreA - scoreB);
          return (
            <div key={key} className="grid grid-cols-3 border-t border-gray-200 dark:border-gray-700">
              <div
                className="px-3 py-3 flex flex-col items-center justify-center"
                style={{ backgroundColor: aWins ? `${COLOR_A}18` : undefined }}
              >
                <span className="text-lg font-bold" style={{ color: aWins ? COLOR_A : '#6B7280' }}>{scoreA}</span>
                {aWins && diff > 0 && (
                  <span className="text-xs font-semibold mt-0.5" style={{ color: COLOR_A }}>+{diff} lead</span>
                )}
              </div>
              <div className="px-3 py-3 flex items-center justify-center">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400 text-center">{FACTOR_LABELS[key]}</span>
              </div>
              <div
                className="px-3 py-3 flex flex-col items-center justify-center"
                style={{ backgroundColor: bWins ? `${COLOR_B}18` : undefined }}
              >
                <span className="text-lg font-bold" style={{ color: bWins ? COLOR_B : '#6B7280' }}>{scoreB}</span>
                {bWins && diff > 0 && (
                  <span className="text-xs font-semibold mt-0.5" style={{ color: COLOR_B }}>+{diff} lead</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Overall verdict */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl p-4 text-center" style={{ backgroundColor: `${COLOR_A}15`, border: `1px solid ${COLOR_A}30` }}>
          <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Composite Score</p>
          <p className="text-3xl font-black" style={{ color: COLOR_A }}>{compositeA.toFixed(1)}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">PoW: {powA.toFixed(1)}%</p>
        </div>
        <div className="rounded-xl p-4 text-center bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Factors Won</p>
          <div className="flex items-center justify-center gap-2 mt-1">
            <span className="text-xl font-black" style={{ color: COLOR_A }}>{factorWinsA}</span>
            <span className="text-gray-400">–</span>
            <span className="text-xl font-black" style={{ color: COLOR_B }}>{factorWinsB}</span>
          </div>
          {/* Balance bar */}
          <div className="flex h-2 rounded-full overflow-hidden mt-2">
            <div className="transition-all duration-500" style={{ width: `${(factorWinsA / FACTOR_KEYS.length) * 100}%`, backgroundColor: COLOR_A }} />
            <div className="transition-all duration-500" style={{ width: `${(factorWinsB / FACTOR_KEYS.length) * 100}%`, backgroundColor: COLOR_B }} />
          </div>
        </div>
        <div className="rounded-xl p-4 text-center" style={{ backgroundColor: `${COLOR_B}15`, border: `1px solid ${COLOR_B}30` }}>
          <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Composite Score</p>
          <p className="text-3xl font-black" style={{ color: COLOR_B }}>{compositeB.toFixed(1)}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">PoW: {powB.toFixed(1)}%</p>
        </div>
      </div>

      {/* Key insight */}
      <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-blue-600 dark:text-blue-400 mb-1">Key Insight</p>
        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{keyInsight}</p>
      </div>
    </div>
  );
}
