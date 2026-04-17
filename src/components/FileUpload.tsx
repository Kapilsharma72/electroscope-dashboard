import React, { useCallback, useRef, useState } from 'react';
import Papa from 'papaparse';
import { v4 as uuidv4 } from 'uuid';
import type { Candidate, FactorScores } from '../types/candidate';

interface FileUploadProps {
  onLoad: (candidates: Candidate[]) => void;
}

const SCORE_FIELDS: (keyof FactorScores)[] = [
  'incumbency',
  'partyStrength',
  'pastWork',
  'personalBase',
  'religiousCasteBloc',
  'digitalSentiment',
];

const REQUIRED_CSV_HEADERS = ['name', 'party', 'isIncumbent', ...SCORE_FIELDS];

function isValidScore(value: unknown): value is number {
  const n = Number(value);
  return !isNaN(n) && n >= 0 && n <= 100;
}

function parseIsIncumbent(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  const s = String(value).trim().toLowerCase();
  if (s === 'true' || s === '1') return true;
  if (s === 'false' || s === '0') return false;
  throw new Error(`Invalid isIncumbent value: "${value}"`);
}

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
    throw new Error(`Row ${rowNum}: invalid "isIncumbent" — expected true/false or 1/0`);
  }

  const scores: Partial<FactorScores> = {};
  for (const field of SCORE_FIELDS) {
    const raw = row[field];
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      throw new Error(`Row ${rowNum}: missing score field "${field}"`);
    }
    if (!isValidScore(raw)) {
      throw new Error(`Row ${rowNum}: "${field}" must be a number between 0 and 100 (got "${raw}")`);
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

function parseJson(text: string): Candidate[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON: could not parse file');
  }

  if (!Array.isArray(parsed)) {
    throw new Error('JSON must be an array of candidate objects');
  }

  return (parsed as ParsedRow[]).map((row, i) => rowToCandidate(row, i));
}

function validateCount(candidates: Candidate[]): void {
  if (candidates.length < 2 || candidates.length > 4) {
    throw new Error(
      `File contains ${candidates.length} candidate(s). Valid range is 2–4 candidates.`
    );
  }
}

export default function FileUpload({ onLoad }: FileUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function downloadSampleCsv() {
    const header = 'name,party,isIncumbent,incumbency,partyStrength,pastWork,personalBase,religiousCasteBloc,digitalSentiment';
    const rows = [
      'Candidate Alpha,Party A,true,75,80,70,65,60,72',
      'Candidate Beta,Party B,false,40,65,60,70,55,68',
      'Candidate Gamma,Party C,false,30,50,55,60,70,45',
    ];
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_candidates.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  const processFile = useCallback(
    (file: File) => {
      setError(null);

      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext !== 'csv' && ext !== 'json') {
        setError('Unsupported file type. Please upload a .csv or .json file.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        try {
          let candidates: Candidate[];
          if (ext === 'csv') {
            candidates = parseCsv(text);
          } else {
            candidates = parseJson(text);
          }
          validateCount(candidates);
          onLoad(candidates);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Unknown error parsing file');
        }
      };
      reader.onerror = () => setError('Failed to read file');
      reader.readAsText(file);
    },
    [onLoad]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
      // Reset so the same file can be re-uploaded after fixing
      e.target.value = '';
    },
    [processFile]
  );

  return (
    <div className="w-full">
      <div
        role="button"
        tabIndex={0}
        aria-label="Drop CSV or JSON file here, or click to browse"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        className={[
          'flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 cursor-pointer transition-colors',
          isDragOver
            ? 'border-blue-500 bg-blue-500/10 dark:bg-blue-500/20'
            : 'border-gray-400 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-gray-700',
        ].join(' ')}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={`h-10 w-10 ${isDragOver ? 'text-blue-500' : 'text-gray-400 dark:text-gray-500'}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
          />
        </svg>

        <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
          {isDragOver ? 'Drop file to upload' : 'Drag & drop a file here'}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Supports <span className="font-semibold">.csv</span> and{' '}
          <span className="font-semibold">.json</span> — 2 to 4 candidates
        </p>
        <span className="mt-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors">
          Browse file
        </span>

        <input
          ref={inputRef}
          type="file"
          accept=".csv,.json"
          className="hidden"
          onChange={handleInputChange}
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="mt-0.5 h-4 w-4 shrink-0"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <button
        onClick={downloadSampleCsv}
        className="mt-2 w-full text-xs text-blue-600 dark:text-blue-400 hover:underline text-center py-1"
        type="button"
      >
        ↓ Download sample CSV template
      </button>
    </div>
  );
}
