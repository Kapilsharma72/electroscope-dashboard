import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Candidate, FactorKey } from '../types/candidate';

interface CandidateFormProps {
  onAdd: (candidate: Candidate) => void;
  disabled: boolean; // true when 4 candidates already added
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

interface FormErrors {
  name?: string;
  party?: string;
}

const initialScores = (): Record<FactorKey, number> => ({
  incumbency: 50,
  partyStrength: 50,
  pastWork: 50,
  personalBase: 50,
  religiousCasteBloc: 50,
  digitalSentiment: 50,
});

export default function CandidateForm({ onAdd, disabled }: CandidateFormProps) {
  const [name, setName] = useState('');
  const [party, setParty] = useState('');
  const [isIncumbent, setIsIncumbent] = useState(false);
  const [scores, setScores] = useState<Record<FactorKey, number>>(initialScores());
  const [errors, setErrors] = useState<FormErrors>({});

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!name.trim()) newErrors.name = 'Candidate name is required.';
    if (!party.trim()) newErrors.party = 'Party name is required.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const candidate: Candidate = {
      id: uuidv4(),
      name: name.trim(),
      party: party.trim(),
      isIncumbent,
      scores: { ...scores },
    };

    onAdd(candidate);

    // Reset form
    setName('');
    setParty('');
    setIsIncumbent(false);
    setScores(initialScores());
    setErrors({});
  };

  const handleScoreChange = (key: FactorKey, value: number) => {
    setScores((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow space-y-4"
      aria-label="Add candidate form"
    >
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
        Add Candidate
      </h2>

      {disabled && (
        <p className="text-sm text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 rounded px-3 py-2">
          Maximum of 4 candidates reached. Remove a candidate to add another.
        </p>
      )}

      {/* Name */}
      <div>
        <label
          htmlFor="candidate-name"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
        >
          Candidate Name
        </label>
        <input
          id="candidate-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={disabled}
          placeholder="e.g. Narendra Modi"
          className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        {errors.name && (
          <p className="mt-1 text-xs text-red-500 dark:text-red-400">{errors.name}</p>
        )}
      </div>

      {/* Party */}
      <div>
        <label
          htmlFor="candidate-party"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
        >
          Party
        </label>
        <input
          id="candidate-party"
          type="text"
          value={party}
          onChange={(e) => setParty(e.target.value)}
          disabled={disabled}
          placeholder="e.g. BJP"
          className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        {errors.party && (
          <p className="mt-1 text-xs text-red-500 dark:text-red-400">{errors.party}</p>
        )}
      </div>

      {/* Incumbency */}
      <div className="flex items-center gap-2">
        <input
          id="candidate-incumbent"
          type="checkbox"
          checked={isIncumbent}
          onChange={(e) => setIsIncumbent(e.target.checked)}
          disabled={disabled}
          className="h-4 w-4 rounded border-gray-300 dark:border-gray-600 text-blue-500 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        <label
          htmlFor="candidate-incumbent"
          className="text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          Incumbent
        </label>
      </div>

      {/* Factor Sliders */}
      <div className="space-y-3">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Factor Scores</p>
        {FACTOR_KEYS.map((key) => (
          <div key={key}>
            <div className="flex justify-between items-center mb-1">
              <label
                htmlFor={`slider-${key}`}
                className="text-xs text-gray-600 dark:text-gray-400"
              >
                {FACTOR_LABELS[key]}
              </label>
              <span className="text-xs font-mono text-blue-600 dark:text-blue-400 w-8 text-right">
                {scores[key]}
              </span>
            </div>
            <input
              id={`slider-${key}`}
              type="range"
              min={0}
              max={100}
              step={1}
              value={scores[key]}
              onChange={(e) => handleScoreChange(key, Number(e.target.value))}
              disabled={disabled}
              className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-gray-200 dark:bg-gray-600 accent-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
        ))}
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={disabled}
        className="w-full rounded-md bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 dark:disabled:bg-gray-600 text-white text-sm font-medium py-2 px-4 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 disabled:cursor-not-allowed"
      >
        Add Candidate
      </button>
    </form>
  );
}
