import { PieChart, Pie, Cell } from 'recharts';
import type { Candidate, PowResult, TurnoutScenario } from '../types/candidate';

interface PoWGaugeProps {
  candidates: Candidate[];
  powResults: PowResult[];
  scenario: TurnoutScenario;
  onScenarioChange: (s: TurnoutScenario) => void;
}

const CANDIDATE_COLORS = ['#3B82F6', '#F97316', '#10B981', '#8B5CF6'];
const UNFILLED_COLOR = '#374151';

const SCENARIOS: { value: TurnoutScenario; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'base', label: 'Base' },
  { value: 'high', label: 'High' },
];

export default function PoWGauge({
  candidates,
  powResults,
  scenario,
  onScenarioChange,
}: PoWGaugeProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Probability of Winning
        </h2>
        <div className="flex gap-2">
          {SCENARIOS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => onScenarioChange(value)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                scenario === value
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {candidates.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          Add at least 2 candidates to view PoW gauges.
        </p>
      ) : (
        <div className="flex flex-wrap justify-center gap-8">
          {candidates.map((candidate, index) => {
            const color = CANDIDATE_COLORS[index % CANDIDATE_COLORS.length];
            const result = powResults.find((r) => r.candidateId === candidate.id);
            const pow = result ? result.pow[scenario] : 0;
            const data = [
              { value: pow },
              { value: Math.max(0, 100 - pow) },
            ];

            return (
              <div key={candidate.id} className="flex flex-col items-center gap-2">
                <div className="relative" style={{ width: 180, height: 180 }}>
                  <PieChart width={180} height={180}>
                    <Pie
                      data={data}
                      cx={90}
                      cy={90}
                      innerRadius={60}
                      outerRadius={80}
                      startAngle={90}
                      endAngle={-270}
                      dataKey="value"
                      strokeWidth={0}
                      isAnimationActive={true}
                    >
                      <Cell fill={color} />
                      <Cell fill={UNFILLED_COLOR} />
                    </Pie>
                  </PieChart>
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
                    aria-hidden="true"
                  >
                    <span className="text-lg font-bold" style={{ color }}>
                      {pow.toFixed(1)}%
                    </span>
                    {result?.confidenceMargin !== undefined && (
                      <span className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                        ± {result.confidenceMargin}%
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-center">
                  <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                    {candidate.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {candidate.party}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
