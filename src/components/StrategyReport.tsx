import type { Candidate, StrategyReport } from '../types/candidate';

const CANDIDATE_COLORS = ['#3B82F6', '#F97316', '#10B981', '#8B5CF6'];

interface StrategyReportProps {
  candidates: Candidate[];
  constituency: string;
  onRequest: () => void;
  streamingText?: string;
  isStreaming?: boolean;
  aiDone?: boolean;
  error?: string;
  report?: StrategyReport;
}

export default function StrategyReportView({
  candidates,
  constituency,
  onRequest,
  streamingText,
  isStreaming,
  aiDone,
  error,
  report,
}: StrategyReportProps) {
  const hasReport = !!report;
  const hasContent = isStreaming || hasReport || !!error;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">AI Strategy Report</h2>
          {constituency && (
            <p className="text-sm text-gray-500 dark:text-gray-400">Constituency: {constituency}</p>
          )}
        </div>
        <button
          onClick={onRequest}
          disabled={isStreaming || candidates.length < 2}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-white text-sm font-medium
            disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 ${
            aiDone ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {isStreaming && (
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          )}
          {isStreaming ? 'Generating…' : aiDone ? 'Analysis complete ✓' : hasReport ? 'Regenerate Analysis' : 'Generate Analysis'}
        </button>
      </div>

      {candidates.length < 2 && (
        <p className="text-sm text-yellow-600 dark:text-yellow-400">
          Add at least 2 candidates to generate an analysis.
        </p>
      )}

      {/* Loading state */}
      {isStreaming && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 p-6 text-center">
          <div className="flex justify-center mb-3">
            <svg className="animate-spin h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          </div>
          <p className="text-sm font-medium text-blue-700 dark:text-blue-300">{streamingText || 'Generating analysis…'}</p>
        </div>
      )}

      {/* Error state */}
      {error && !isStreaming && !hasReport && (
        <div className="rounded-lg border border-red-300 bg-red-50 dark:border-red-700 dark:bg-red-900/20 p-4">
          <p className="text-sm font-medium text-red-700 dark:text-red-400">Analysis failed</p>
          <p className="mt-1 text-sm text-red-600 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Completed report */}
      {report && !isStreaming && (
        <div className="space-y-5">

          {/* 1. WINNER BANNER */}
          <div className="rounded-xl bg-gradient-to-r from-blue-600 to-blue-800 p-5 text-white shadow-lg">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-blue-200">Projected Winner</span>
                <h3 className="text-2xl font-bold mt-1">{report.frontrunner}</h3>
                <p className="mt-2 text-sm text-blue-100 leading-relaxed max-w-xl">{report.winnerAnalysis}</p>
              </div>
              <div className="flex-shrink-0 bg-white/20 rounded-full px-4 py-2 text-sm font-bold">
                🏆 FRONTRUNNER
              </div>
            </div>
          </div>

          {/* 2. STRATEGIC GAP CARDS */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-3">
              Strategic Gap Analysis
            </h3>
            <div className={`grid gap-4 ${candidates.length <= 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {report.strategicGaps.map((gap, i) => (
                <div
                  key={gap.candidate}
                  className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: CANDIDATE_COLORS[i % CANDIDATE_COLORS.length] }}
                    />
                    <span className="font-semibold text-gray-900 dark:text-gray-100 text-sm">{gap.candidate}</span>
                    <span className="ml-auto text-xs text-gray-400 dark:text-gray-500">
                      {candidates.find((c) => c.name === gap.candidate)?.party}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 text-xs font-medium px-2.5 py-1">
                      <span>✦</span> {gap.strength}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 text-xs font-medium px-2.5 py-1">
                      <span>▼</span> {gap.vulnerability}
                    </span>
                  </div>
                  <p className="text-xs text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/20 rounded-lg px-3 py-2 leading-relaxed">
                    💡 {gap.recommendation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 3. SENTIMENT BREAKDOWN */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-3">
              Sentiment Breakdown
            </h3>
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 space-y-4">
              {report.sentimentScores.map((s, i) => (
                <div key={s.candidate}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: CANDIDATE_COLORS[i % CANDIDATE_COLORS.length] }}
                      />
                      <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{s.candidate}</span>
                    </div>
                    <span className="text-xs text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-700 rounded-full px-2 py-0.5">
                      {s.topIssue}
                    </span>
                  </div>
                  <div className="flex h-3 rounded-full overflow-hidden gap-px">
                    <div
                      className="bg-green-500 transition-all duration-500"
                      style={{ width: `${s.positive}%` }}
                      title={`Positive: ${s.positive}%`}
                    />
                    <div
                      className="bg-gray-400 dark:bg-gray-500 transition-all duration-500"
                      style={{ width: `${s.neutral}%` }}
                      title={`Neutral: ${s.neutral}%`}
                    />
                    <div
                      className="bg-red-500 transition-all duration-500"
                      style={{ width: `${s.negative}%` }}
                      title={`Negative: ${s.negative}%`}
                    />
                  </div>
                  <div className="flex gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
                    <span className="text-green-600 dark:text-green-400">+{s.positive}%</span>
                    <span>{s.neutral}% neutral</span>
                    <span className="text-red-500 dark:text-red-400">−{s.negative}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. INSIGHT CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">👥</span>
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Swing Voter Insight
                </span>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{report.swingVoterInsight}</p>
            </div>
            <div className="rounded-xl border border-amber-200 dark:border-amber-700/50 bg-amber-50 dark:bg-amber-900/20 p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">⚠️</span>
                <span className="text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                  Turnout Warning
                </span>
              </div>
              <p className="text-sm text-amber-800 dark:text-amber-200 leading-relaxed">{report.turnoutWarning}</p>
            </div>
          </div>

        </div>
      )}

      {/* Empty state */}
      {!hasContent && candidates.length >= 2 && (
        <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-600 p-8 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Click "Generate Analysis" to get an AI-powered strategic report for{' '}
            <span className="font-medium text-gray-700 dark:text-gray-300">{constituency || 'this constituency'}</span>.
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Works without an API key — uses realistic mock data.</p>
        </div>
      )}
    </div>
  );
}
