import { useState, useEffect } from 'react';
import type { DemographicProfile } from '../data/mockConstituencies';
import type { Weights } from '../types/candidate';

interface ConstituencyPanelProps {
  constituency: string;
  demographics: DemographicProfile | undefined;
  recommendedWeights: Weights | undefined;
}

function BreakdownBar({ label, data, colorClass }: {
  label: string;
  data: Record<string, number>;
  colorClass: (key: string) => string;
}) {
  return (
    <div>
      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{label}</span>
      <div className="flex flex-wrap gap-1.5 mt-1">
        {Object.entries(data).map(([key, pct]) => (
          <span
            key={key}
            className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${colorClass(key)}`}
          >
            {key} {pct}%
          </span>
        ))}
      </div>
    </div>
  );
}

function religiousColor(key: string): string {
  const map: Record<string, string> = {
    Hindu: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
    Muslim: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
    Christian: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    Jain: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
    Other: 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300',
  };
  return map[key] ?? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300';
}

function casteColor(key: string): string {
  const map: Record<string, string> = {
    General: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    OBC: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300',
    SC: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
    ST: 'bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300',
    Minority: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
  };
  return map[key] ?? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300';
}

export default function ConstituencyPanel({ constituency, demographics, recommendedWeights }: ConstituencyPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [visible, setVisible] = useState(false);

  // Slide-in animation on constituency change
  useEffect(() => {
    setVisible(false);
    const t = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(t);
  }, [constituency]);

  if (!demographics) return null;

  const turnoutYears = Object.entries(demographics.historicalTurnout).sort(([a], [b]) => Number(a) - Number(b));

  return (
    <div
      className={`rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 overflow-hidden transition-all duration-300 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
      }`}
    >
      {/* Header — always visible */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
      >
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-bold text-blue-800 dark:text-blue-200">
            🗺 Constituency Intelligence: {constituency}
          </span>
          <span className="text-xs text-blue-600 dark:text-blue-400">
            {demographics.totalVoters} voters
          </span>
          {turnoutYears.map(([yr, pct]) => (
            <span key={yr} className="text-xs text-blue-500 dark:text-blue-400">
              {yr}: {pct}% turnout
            </span>
          ))}
          <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
            ~{demographics.swingVoterEstimate}% swing voters
          </span>
          <span className="text-xs text-blue-500 dark:text-blue-400">
            Urban {demographics.urbanRural.urban}%
          </span>
        </div>
        <span className="text-blue-500 dark:text-blue-400 text-xs ml-2 flex-shrink-0">
          {collapsed ? '▶ expand' : '▼ collapse'}
        </span>
      </button>

      {/* Expanded content */}
      {!collapsed && (
        <div className="px-4 pb-4 space-y-4 border-t border-blue-200 dark:border-blue-800 pt-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BreakdownBar label="Religious Composition" data={demographics.religiousBreakdown} colorClass={religiousColor} />
            <BreakdownBar label="Caste Composition" data={demographics.casteBreakdown} colorClass={casteColor} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Key Issues</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {demographics.keyIssues.map((issue) => (
                  <span key={issue} className="text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded-full">
                    {issue}
                  </span>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div>
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Incumbency Advantage</span>
                <p className="text-xs text-gray-700 dark:text-gray-300 mt-0.5">{demographics.incumbentAdvantage}</p>
              </div>
            </div>
          </div>

          {recommendedWeights && (
            <div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Auto-Applied Weights
              </span>
              <div className="flex flex-wrap gap-2 mt-1">
                {Object.entries(recommendedWeights).map(([key, val]) => (
                  <span
                    key={key}
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      val > 20
                        ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                        : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                    title={val > 20 ? 'High-weight factor for this constituency' : ''}
                  >
                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())} {val}%
                    {val > 20 && ' ⚡'}
                  </span>
                ))}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 italic">{demographics.weightRationale}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
