import { useRef, useState } from 'react';
import type {
  Candidate,
  Weights,
  CompositeResult,
  PowResult,
  TurnoutScenario,
  StrategyReport as StrategyReportType,
} from '../types/candidate';
import MatrixTable from './MatrixTable';
import RadarChartView from './RadarChartView';
import PoWGauge from './PoWGauge';
import StrategyReport from './StrategyReport';
import ScenarioSimulator from './ScenarioSimulator';
import HeadToHead from './HeadToHead';
import ConstituencyPanel from './ConstituencyPanel';
import type { DemographicProfile } from '../data/mockConstituencies';

interface DashboardProps {
  candidates: Candidate[];
  weights: Weights;
  scores: CompositeResult[];
  powResults: PowResult[];
  constituency: string;
  scenario: TurnoutScenario;
  onScenarioChange: (s: TurnoutScenario) => void;
  onAiRequest: () => void;
  streamingText?: string;
  isStreaming?: boolean;
  aiDone?: boolean;
  aiError?: string;
  aiReport?: StrategyReportType;
  demographics?: DemographicProfile;
  recommendedWeights?: Weights;
}

type TabId = 'matrix' | 'radar' | 'pow' | 'ai' | 'scenario' | 'h2h';

const TABS: { id: TabId; label: string }[] = [
  { id: 'matrix',   label: 'Matrix Table' },
  { id: 'radar',    label: 'Radar Chart' },
  { id: 'pow',      label: 'PoW Gauge' },
  { id: 'ai',       label: 'AI Strategy Report' },
  { id: 'scenario', label: 'Scenario Simulator' },
  { id: 'h2h',      label: 'Head to Head' },
];

export default function Dashboard({
  candidates,
  weights,
  scores,
  powResults,
  constituency,
  scenario,
  onScenarioChange,
  onAiRequest,
  streamingText,
  isStreaming,
  aiDone,
  aiError,
  aiReport,
  demographics,
  recommendedWeights,
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<TabId>('matrix');
  const [isExporting, setIsExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const [exportError, setExportError] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const handleExport = async () => {
    if (!contentRef.current || isExporting) return;
    setIsExporting(true);
    setExportDone(false);
    setExportError(false);

    // Switch to matrix tab for most reliable capture (no SVG charts)
    const prevTab = activeTab;
    setActiveTab('matrix');
    await new Promise((r) => setTimeout(r, 400)); // wait for tab render

    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');

      // Temporarily force light background on the capture target so html2canvas
      // doesn't produce a black canvas in dark mode
      const el = contentRef.current;
      const prevBg = el.style.background;
      const isDark = document.documentElement.classList.contains('dark');
      if (isDark) el.style.background = '#1F2937';

      const canvas = await html2canvas(el, {
        backgroundColor: isDark ? '#1F2937' : '#ffffff',
        scale: 1.5,
        useCORS: true,
        allowTaint: false,
        logging: false,
        foreignObjectRendering: false,
        // Skip elements that html2canvas can't render (recharts SVG internals)
        ignoreElements: (element) => {
          return element.tagName === 'SCRIPT' || element.tagName === 'STYLE';
        },
      });

      if (isDark) el.style.background = prevBg;

      // Validate canvas has actual content
      if (canvas.width === 0 || canvas.height === 0) {
        throw new Error('Canvas is empty — nothing to export');
      }

      const imgData = canvas.toDataURL('image/jpeg', 0.92);

      // Use A4 landscape, fit image proportionally
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();

      const imgAspect = canvas.width / canvas.height;
      let drawW = pageW - 10;
      let drawH = drawW / imgAspect;
      if (drawH > pageH - 10) {
        drawH = pageH - 10;
        drawW = drawH * imgAspect;
      }
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;

      pdf.addImage(imgData, 'JPEG', x, y, drawW, drawH);

      const date = new Date().toISOString().slice(0, 10);
      const safeName = (constituency || 'export').replace(/\s+/g, '_');
      pdf.save(`${safeName}_${date}.pdf`);

      setExportDone(true);
      setTimeout(() => setExportDone(false), 3000);
    } catch (err) {
      console.error('PDF export failed:', err);
      setExportError(true);
      setTimeout(() => setExportError(false), 4000);
    } finally {
      setIsExporting(false);
      setActiveTab(prevTab); // restore original tab
    }
  };

  // Current PoW array for scenario simulator
  const currentPoW = candidates.map((c) => {
    const r = powResults.find((p) => p.candidateId === c.id);
    return r?.pow[scenario] ?? 0;
  });

  return (
    <div className="relative bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
      {/* PDF export overlay */}
      {isExporting && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/50 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 text-white">
            <svg className="animate-spin h-8 w-8" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            <span className="text-sm font-medium">Generating PDF…</span>
          </div>
        </div>
      )}

      {/* Constituency Intelligence Panel */}
      {demographics && (
        <div className="px-4 pt-4">
          <ConstituencyPanel
            constituency={constituency}
            demographics={demographics}
            recommendedWeights={recommendedWeights}
          />
        </div>
      )}

      {/* Tab bar + export button */}
      <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-4 overflow-x-auto mt-3">
        <div className="flex gap-0 min-w-0">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`px-3 py-3 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${
                activeTab === id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          onClick={handleExport}
          disabled={isExporting}
          className={`ml-2 flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg text-white text-xs sm:text-sm font-medium
            disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 ${
            exportError ? 'bg-red-600 hover:bg-red-700' :
            exportDone  ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'
          }`}
          aria-label="Export dashboard as PDF"
        >
          {isExporting ? (
            <>
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Generating…
            </>
          ) : exportError ? (
            '✗ Export failed'
          ) : exportDone ? (
            '✓ Downloaded'
          ) : (
            <>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
              </svg>
              Export PDF
            </>
          )}
        </button>
      </div>

      {/* Tab content with fade-in animation */}
      <div ref={contentRef} key={activeTab} className="p-4 sm:p-6 animate-fadeIn">
        {activeTab === 'matrix' && (
          <MatrixTable candidates={candidates} scores={scores} />
        )}
        {activeTab === 'radar' && (
          <RadarChartView candidates={candidates} />
        )}
        {activeTab === 'pow' && (
          <PoWGauge
            candidates={candidates}
            powResults={powResults}
            scenario={scenario}
            onScenarioChange={onScenarioChange}
          />
        )}
        {activeTab === 'ai' && (
          <StrategyReport
            candidates={candidates}
            constituency={constituency}
            onRequest={onAiRequest}
            streamingText={streamingText}
            isStreaming={isStreaming}
            aiDone={aiDone}
            error={aiError}
            report={aiReport}
          />
        )}
        {activeTab === 'scenario' && (
          <ScenarioSimulator
            candidates={candidates}
            weights={weights}
            currentPoW={currentPoW}
            turnout={scenario}
          />
        )}
        {activeTab === 'h2h' && (
          <HeadToHead
            candidates={candidates}
            scores={scores}
            powResults={powResults}
            scenario={scenario}
          />
        )}
      </div>
    </div>
  );
}
