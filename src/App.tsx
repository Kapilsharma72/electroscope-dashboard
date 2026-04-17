import { useState, useEffect } from 'react';
import type {
  Candidate,
  Weights,
  TurnoutScenario,
  CompositeResult,
  PowResult,
  StrategyReport,
} from './types/candidate';
import { DEFAULT_WEIGHTS } from './types/candidate';
import {
  computeCompositeScore,
  computePoW,
  weightsAreValid,
} from './engine/scoringEngine';
import { generateStrategyReport } from './services/claudeApi';
import { SAMPLE_CONSTITUENCIES, CONSTITUENCY_DATA } from './data/mockConstituencies';
import type { DemographicProfile } from './data/mockConstituencies';
import CandidateForm from './components/CandidateForm';
import WeightSliders from './components/WeightSliders';
import Dashboard from './components/Dashboard';
import FileUpload from './components/FileUpload';

const CONSTITUENCY_NAMES = Object.keys(SAMPLE_CONSTITUENCIES);

export default function App() {
  // ── Global state ──────────────────────────────────────────────────────────
  const [candidates, setCandidates] = useState<Candidate[]>(
    SAMPLE_CONSTITUENCIES['Varanasi']
  );
  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS);
  const [turnoutScenario, setTurnoutScenario] = useState<TurnoutScenario>('base');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [constituency, setConstituency] = useState('Varanasi');

  // AI streaming state
  const [streamingText, setStreamingText] = useState<string>('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [aiError, setAiError] = useState<string | undefined>(undefined);
  const [aiReport, setAiReport] = useState<StrategyReport | undefined>(undefined);
  const [weightToast, setWeightToast] = useState<string>('');
  const [demographics, setDemographics] = useState<DemographicProfile | undefined>(
    CONSTITUENCY_DATA['Varanasi']?.demographics,
  );

  // ── Theme effect ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // ── Derived values (computed on every render) ─────────────────────────────
  const scores: CompositeResult[] = candidates.map((c) => ({
    candidateId: c.id,
    compositeScore: computeCompositeScore(c.scores, weights),
  }));

  const powResults: PowResult[] = (() => {
    if (!weightsAreValid(weights) || candidates.length < 2) return [];
    const compositeScores = scores.map((s) => s.compositeScore);
    const low  = computePoW(compositeScores, 'low',  candidates);
    const base = computePoW(compositeScores, 'base', candidates);
    const high = computePoW(compositeScores, 'high', candidates);
    // Swing voter % from constituency demographics widens the confidence margin
    // Higher swing voter share = more uncertainty = wider ± band
    const swingBonus = demographics ? Math.round(demographics.swingVoterEstimate * 0.15) : 0;
    const adjustedMargin = Math.min(12, base.confidenceMargin + swingBonus);
    return candidates.map((c, i) => ({
      candidateId: c.id,
      pow: {
        low:  low.pow[i]  ?? 0,
        base: base.pow[i] ?? 0,
        high: high.pow[i] ?? 0,
      } as Record<TurnoutScenario, number>,
      confidenceMargin: adjustedMargin,
    }));
  })();

  // ── Candidate management ──────────────────────────────────────────────────
  function handleAddCandidate(candidate: Candidate) {
    setCandidates((prev) => [...prev, candidate]);
  }

  function handleRemoveCandidate(id: string) {
    setCandidates((prev) => prev.filter((c) => c.id !== id));
  }

  function handleLoadCandidates(loaded: Candidate[]) {
    setCandidates(loaded);
  }

  // ── Sample constituency selector ──────────────────────────────────────────
  function handleConstituencyChange(name: string) {
    setConstituency(name);
    setCandidates(SAMPLE_CONSTITUENCIES[name]);
    // Apply recommended weights for this constituency
    const data = CONSTITUENCY_DATA[name];
    if (data?.recommendedWeights) {
      setWeights(data.recommendedWeights);
      setWeightToast(`Weights updated to match ${name} voter behavior patterns.`);
    }
    setDemographics(data?.demographics);
    // Reset AI state when switching constituency
    setStreamingText('');
    setIsStreaming(false);
    setAiError(undefined);
    setAiReport(undefined);
  }

  // ── AI report ─────────────────────────────────────────────────────────────
  const [aiDone, setAiDone] = useState(false);

  async function handleAiRequest() {
    if (candidates.length < 2 || isStreaming) return;
    setIsStreaming(true);
    setAiDone(false);
    setStreamingText('Generating analysis…');
    setAiError(undefined);
    setAiReport(undefined);

    const compositeScores = scores.map((s) => s.compositeScore);
    const powScores = powResults.map((r) => r.pow['base']);

    try {
      const report = await generateStrategyReport(candidates, constituency, compositeScores, powScores);
      setAiReport(report);
      setStreamingText('');
      setAiDone(true);
      setTimeout(() => setAiDone(false), 2000);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unknown error from AI service');
      setStreamingText('');
    } finally {
      setIsStreaming(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-200">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div>
            <span className="text-xl font-bold text-blue-600 dark:text-blue-400 tracking-tight">
              ⚡ ElectroScope
            </span>
            {/* Animated gradient underline */}
            <div className="h-0.5 mt-0.5 rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 bg-[length:200%_100%] animate-gradientShift" />
          </div>
          <span className="hidden sm:inline text-xs text-gray-500 dark:text-gray-400">
            Predictive Political Strategy Dashboard
          </span>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Constituency selector */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="constituency-select"
              className="text-xs font-medium text-gray-600 dark:text-gray-400 whitespace-nowrap"
            >
              Sample:
            </label>
            <select
              id="constituency-select"
              value={constituency}
              onChange={(e) => handleConstituencyChange(e.target.value)}
              className="text-sm rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {CONSTITUENCY_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {/* Theme toggle */}
          <button
            onClick={() => setIsDarkMode((d) => !d)}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex items-center gap-1.5 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
          >
            {isDarkMode ? (
              <>
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"
                    clipRule="evenodd"
                  />
                </svg>
                Light
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                </svg>
                Dark
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main layout */}
      <div className="max-w-screen-2xl mx-auto px-4 py-6 flex flex-col md:flex-row gap-6">
        {/* Left sidebar */}
        <aside className="w-full md:w-80 lg:w-96 flex-shrink-0 space-y-4">
          {/* Candidate list with remove buttons */}
          {candidates.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm space-y-2">
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                Candidates ({candidates.length}/4)
              </h2>
              <p className="text-xs text-gray-400 dark:text-gray-500">🔍 OSINT sentiment indicator shown per candidate</p>
              <ul className="space-y-1">
                {candidates.map((c, i) => {
                  const COLORS = ['text-blue-500', 'text-orange-500', 'text-green-500', 'text-purple-500'];
                  const sentimentScore = c.scores.digitalSentiment;
                  const sentimentLabel = sentimentScore >= 70 ? '🟢' : sentimentScore >= 45 ? '🟡' : '🔴';
                  return (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 bg-gray-50 dark:bg-gray-700"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`text-xs font-bold ${COLORS[i] ?? 'text-gray-500'}`}>
                          {i + 1}
                        </span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                          {c.name}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {c.party}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span title={`OSINT Digital Sentiment: ${sentimentScore}/100`} className="text-xs">
                          {sentimentLabel}
                        </span>
                        <span className="text-xs text-gray-400 dark:text-gray-500 tabular-nums" title="Digital Sentiment score">
                          {sentimentScore}
                        </span>
                        <button
                          onClick={() => handleRemoveCandidate(c.id)}
                          aria-label={`Remove ${c.name}`}
                          className="text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors ml-1"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <CandidateForm
            onAdd={handleAddCandidate}
            disabled={candidates.length >= 4}
          />

          <WeightSliders
            weights={weights}
            onChange={setWeights}
            onReset={() => { setWeights(DEFAULT_WEIGHTS); setWeightToast(''); }}
            constituencyToast={weightToast}
          />

          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm space-y-2">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
              Import from File
            </h2>
            <FileUpload onLoad={handleLoadCandidates} />
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0">
          {candidates.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-12 flex flex-col items-center justify-center text-center gap-4">
              <div className="text-4xl animate-bounce">←</div>
              <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                Add at least 2 candidates on the left to begin analysis
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Use the form below the candidate list, or select a sample constituency from the dropdown above.
              </p>
            </div>
          ) : (
          <Dashboard
            candidates={candidates}
            weights={weights}
            scores={scores}
            powResults={powResults}
            constituency={constituency}
            scenario={turnoutScenario}
            onScenarioChange={setTurnoutScenario}
            onAiRequest={handleAiRequest}
            streamingText={streamingText}
            isStreaming={isStreaming}
            aiDone={aiDone}
            aiError={aiError}
            aiReport={aiReport}
            demographics={demographics}
            recommendedWeights={CONSTITUENCY_DATA[constituency]?.recommendedWeights}
          />
          )}
        </main>
      </div>
    </div>
  );
}
