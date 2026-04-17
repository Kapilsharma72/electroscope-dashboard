import type { Candidate, CompositeResult, FactorKey } from '../types/candidate';
import { getCellColor } from '../engine/scoringEngine';

interface MatrixTableProps {
  candidates: Candidate[];
  scores: CompositeResult[];
}

const FACTOR_LABELS: Record<FactorKey, string> = {
  incumbency: 'Incumbency',
  partyStrength: 'Party Strength',
  pastWork: 'Past Work',
  personalBase: 'Personal Base',
  religiousCasteBloc: 'Religious / Caste Bloc',
  digitalSentiment: 'Digital Sentiment',
};

const FACTOR_KEYS: FactorKey[] = [
  'incumbency',
  'partyStrength',
  'pastWork',
  'personalBase',
  'religiousCasteBloc',
  'digitalSentiment',
];

const COLOR_MAP: Record<'red' | 'yellow' | 'green', string> = {
  red: '#EF4444',
  yellow: '#F59E0B',
  green: '#10B981',
};

export default function MatrixTable({ candidates, scores }: MatrixTableProps) {
  if (candidates.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400 dark:text-gray-500">
        Add at least one candidate to see the matrix.
      </div>
    );
  }

  const getCompositeScore = (candidateId: string): number => {
    return scores.find((s) => s.candidateId === candidateId)?.compositeScore ?? 0;
  };

  const leaderId = scores.length > 0
    ? scores.reduce((best, s) => s.compositeScore > (scores.find((x) => x.candidateId === best)?.compositeScore ?? 0) ? s.candidateId : best, scores[0]!.candidateId)
    : null;

  return (
    <div className="overflow-x-auto">
      <div
        className="grid min-w-max"
        style={{
          gridTemplateColumns: `minmax(180px, 1fr) repeat(${candidates.length}, minmax(120px, 1fr))`,
        }}
      >
        {/* Header row */}
        <div className="px-4 py-3 font-semibold text-sm text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 rounded-tl-lg">
          Factor
        </div>
        {candidates.map((candidate) => (
          <div
            key={candidate.id}
            className="px-4 py-3 font-semibold text-sm text-center text-gray-800 dark:text-gray-100 bg-gray-100 dark:bg-gray-800 border-b border-l border-gray-200 dark:border-gray-700 last:rounded-tr-lg"
          >
            <div className="flex items-center justify-center gap-1">
              {candidate.id === leaderId && <span title="Leader">👑</span>}
              {candidate.name}
            </div>
            <div className="text-xs font-normal text-gray-500 dark:text-gray-400 mt-0.5">
              {candidate.party}
            </div>
          </div>
        ))}

        {/* Factor rows */}
        {FACTOR_KEYS.map((factor, rowIdx) => {
          const isLastFactor = rowIdx === FACTOR_KEYS.length - 1;
          return (
            <>
              <div
                key={`label-${factor}`}
                className={`px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 ${isLastFactor ? 'rounded-bl-lg' : ''}`}
              >
                {FACTOR_LABELS[factor]}
              </div>
              {candidates.map((candidate) => {
                const score = candidate.scores[factor];
                const color = getCellColor(score);
                const bgColor = COLOR_MAP[color];
                return (
                  <div
                    key={`${candidate.id}-${factor}`}
                    className="px-4 py-3 text-sm font-bold text-center text-white border-b border-l border-gray-200 dark:border-gray-700"
                    style={{ backgroundColor: bgColor }}
                  >
                    {score}
                  </div>
                );
              })}
            </>
          );
        })}

        {/* Composite Score row */}
        <div className="px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 rounded-bl-lg">
          Composite Score
        </div>
        {candidates.map((candidate) => {
          const composite = getCompositeScore(candidate.id);
          const rounded = Math.round(composite * 10) / 10;
          const color = getCellColor(Math.round(composite));
          const bgColor = COLOR_MAP[color];
          return (
            <div
              key={`${candidate.id}-composite`}
              className="px-4 py-2 text-sm font-bold text-center text-white border-l border-gray-200 dark:border-gray-700 flex flex-col items-center gap-1"
              style={{ backgroundColor: bgColor }}
            >
              <span>{rounded}</span>
              <div className="w-full h-1.5 rounded-full bg-white/30 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white/80"
                  style={{ width: `${composite}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
