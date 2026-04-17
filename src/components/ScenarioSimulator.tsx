import { useState, useMemo } from 'react';
import type { Candidate, FactorKey, Weights, TurnoutScenario } from '../types/candidate';
import { computeCompositeScore, computePoW } from '../engine/scoringEngine';

interface ScenarioSimulatorProps {
  candidates: Candidate[];
  weights: Weights;
  currentPoW: number[];
  turnout: TurnoutScenario;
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
const CANDIDATE_COLORS = ['#3B82F6', '#F97316', '#10B981', '#8B5CF6'];

export default function ScenarioSimulator({ candidates, weights, currentPoW, turnout }: ScenarioSimulatorProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [scenarioScores, setScenarioScores] = useState<Record<FactorKey, number>>(
    () => ({ ...candidates[0]?.scores } as Record<FactorKey, number>),
  );

  function handleCandidateChange(idx: number) {
    setSelectedIdx(idx);
    setScenarioScores({ ...candidates[idx]?.scores } as Record<FactorKey, number>);
  }

  function handleReset() {
    setScenarioScores({ ...candidates[selectedIdx]?.scores } as Record<FactorKey, number>);
  }

  // Build hypothetical candidates with modified scores for selected candidate
  const hypotheticalCandidates = useMemo(() =>
    candidates.map((c, i) =>
      i === selectedIdx ? { ...c, scores: { ...scenarioScores } } : c,
    ), [candidates, selectedIdx, scenarioScores]);

  const hypotheticalComposites = useMemo(() =>
    hypotheticalCandidates.map((c) => computeCompositeScore(c.scores, weights)),
    [hypotheticalCandidates, weights]);

  const hypotheticalPoW = useMemo(() =>
    computePoW(hypotheticalComposites, turnout, hypotheticalCandidates).pow,
    [hypotheticalComposites, turnout, hypotheticalCandidates]);

  const maxSwing = Math.max(...hypotheticalPoW.map((p, i) => Math.abs(p - (currentPoW[i] ?? 0))));
  const impactLabel =
    maxSwing < 2  ? 'MINIMAL IMPACT' :
    maxSwing < 5  ? 'MODERATE SHIFT' :
    maxSwing < 10 ? 'SIGNIFICANT SWING' : 'MAJOR REALIGNMENT';
  const impactColor =
    maxSwing < 2  ? 'text-gray-400' :
    maxSwing < 5  ? 'text-yellow-400' :
    maxSwing < 10 ? 'text-orange-400' : 'text-red-400';

  if (candidates.length < 2) {
    return (
      <div className="p-6 text-center text-gray-500 dark:text-gray-400 text-sm">
        Add at least 2 candidates to use the Scenario Simulator.
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Scenario Simulator</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Drag a factor score to see real-time PoW shifts
          </p>
        </div>
        <button
          onClick={handleReset}
          className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-white text-sm rounded-lg transition-colors"
        >
          Reset Scenario
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Controls */}
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-5 space-y-5">
          {/* Candidate selector */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2 block">
              Simulate changes for:
            </label>
            <div className="flex flex-wrap gap-2">
              {candidates.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => handleCandidateChange(i)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    i === selectedIdx
                      ? 'text-white shadow-lg'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                  }`}
                  style={i === selectedIdx ? { backgroundColor: CANDIDATE_COLORS[i % CANDIDATE_COLORS.length] } : {}}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Factor sliders */}
          <div className="space-y-4">
            {FACTOR_KEYS.map((key) => {
              const originalScore = candidates[selectedIdx]?.scores[key] ?? 50;
              const currentVal = scenarioScores[key] ?? 50;
              const delta = currentVal - originalScore;
              return (
                <div key={key}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-700 dark:text-gray-300">{FACTOR_LABELS[key]}</span>
                    <div className="flex items-center gap-2">
                      {delta !== 0 && (
                        <span className={`text-xs font-mono font-bold ${delta > 0 ? 'text-green-500' : 'text-red-500'}`}>
                          {delta > 0 ? '+' : ''}{delta}
                        </span>
                      )}
                      <span className="text-sm font-bold text-blue-500 dark:text-blue-400 w-8 text-right tabular-nums">
                        {currentVal}
                      </span>
                    </div>
                  </div>
                  <div className="relative">
                    {/* Original score marker */}
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-0.5 h-4 bg-gray-400 dark:bg-gray-500 z-10 pointer-events-none rounded-full"
                      style={{ left: `${originalScore}%` }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={currentVal}
                      onChange={(e) => setScenarioScores((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                      className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-gray-200 dark:bg-gray-600 accent-blue-500"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Impact Preview */}
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Live Impact Preview
            </h3>
            <span className={`text-xs font-bold px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 ${impactColor}`}>
              {impactLabel}
            </span>
          </div>

          <div className="space-y-3">
            {candidates.map((c, i) => {
              const original = currentPoW[i] ?? 0;
              const hypothetical = hypotheticalPoW[i] ?? 0;
              const delta = hypothetical - original;
              const isSelected = i === selectedIdx;
              const color = CANDIDATE_COLORS[i % CANDIDATE_COLORS.length];
              return (
                <div
                  key={c.id}
                  className={`p-3 rounded-lg transition-all ${
                    isSelected
                      ? 'bg-white dark:bg-gray-700 ring-1 ring-blue-500/40'
                      : 'bg-white/60 dark:bg-gray-700/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                      <span className={`text-sm font-medium ${isSelected ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                        {c.name}
                      </span>
                      <span className="text-xs text-gray-400">{c.party}</span>
                      {isSelected && (
                        <span className="text-xs bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-300 px-1.5 py-0.5 rounded">
                          Modified
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm font-mono">
                      <span className="text-gray-400 text-xs">{original.toFixed(1)}%</span>
                      <span className="text-gray-400">→</span>
                      <span className="font-bold text-gray-900 dark:text-white">{hypothetical.toFixed(1)}%</span>
                      {Math.abs(delta) >= 0.1 && (
                        <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                          delta > 0
                            ? 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-400/10'
                            : 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-400/10'
                        }`}>
                          {delta > 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}%
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Dual bar: faded = original, solid = hypothetical */}
                  <div className="relative h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                    <div
                      className="absolute h-full rounded-full opacity-30 transition-all duration-300"
                      style={{ width: `${original}%`, backgroundColor: color }}
                    />
                    <div
                      className="absolute h-full rounded-full transition-all duration-300"
                      style={{ width: `${hypothetical}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary insight */}
          <div className="p-3 bg-white/60 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600">
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {maxSwing < 1
                ? 'These scores are already near optimal. Changes have minimal effect on win probability.'
                : `Adjusting ${candidates[selectedIdx]?.name}'s scores shows a ${maxSwing.toFixed(1)}% maximum PoW swing. ${
                    maxSwing > 8
                      ? 'This factor combination is strategically critical — small real-world improvements here could flip the election.'
                      : 'Moderate strategic value — worth pursuing but not a decisive game-changer.'
                  }`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
