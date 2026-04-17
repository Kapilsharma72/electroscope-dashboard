import { useEffect, useState } from 'react';
import type { FactorKey, Weights } from '../types/candidate';

interface WeightSlidersProps {
  weights: Weights;
  onChange: (weights: Weights) => void;
  onReset: () => void;
  constituencyToast?: string; // e.g. "Weights updated for Bengaluru South"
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

export default function WeightSliders({ weights, onChange, onReset, constituencyToast }: WeightSlidersProps) {
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Show toast when constituency changes
  useEffect(() => {
    if (constituencyToast) {
      setToastMsg(constituencyToast);
      setShowToast(true);
      const t = setTimeout(() => setShowToast(false), 4000);
      return () => clearTimeout(t);
    }
  }, [constituencyToast]);

  const weightSum = FACTOR_KEYS.reduce((sum, key) => sum + weights[key], 0);
  const isValid = Math.abs(weightSum - 100) <= 0.01;

  /**
   * Linked slider: when one key changes, redistribute the delta proportionally
   * across the other keys so the total always stays at 100.
   */
  function handleSliderChange(changedKey: FactorKey, newValue: number) {
    const oldValue = weights[changedKey];
    const delta = newValue - oldValue;
    if (delta === 0) return;

    const otherKeys = FACTOR_KEYS.filter((k) => k !== changedKey);
    const otherSum = otherKeys.reduce((s, k) => s + weights[k], 0);

    const updated: Weights = { ...weights, [changedKey]: newValue };

    if (otherSum === 0) {
      // Edge case: all others are 0 — distribute evenly
      const share = Math.round(-delta / otherKeys.length);
      otherKeys.forEach((k) => { updated[k] = Math.max(0, weights[k] + share); });
    } else {
      // Distribute delta proportionally (negative, since total must stay 100)
      let remaining = -delta;
      otherKeys.forEach((k, idx) => {
        if (idx === otherKeys.length - 1) {
          // Last key absorbs rounding remainder
          updated[k] = Math.max(0, weights[k] + remaining);
        } else {
          const proportion = weights[k] / otherSum;
          const adjustment = Math.round(proportion * (-delta));
          updated[k] = Math.max(0, weights[k] + adjustment);
          remaining -= adjustment;
        }
      });
    }

    // Final clamp: ensure total is exactly 100 by adjusting the largest other key
    const newTotal = FACTOR_KEYS.reduce((s, k) => s + updated[k], 0);
    if (newTotal !== 100) {
      const diff = 100 - newTotal;
      const largest = otherKeys.reduce((a, b) => updated[a] >= updated[b] ? a : b);
      updated[largest] = Math.max(0, updated[largest] + diff);
    }

    onChange(updated);
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">Factor Weights</h2>
        <button
          onClick={onReset}
          className="text-sm px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
        >
          Reset Weights
        </button>
      </div>

      {/* Constituency toast */}
      {showToast && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 px-3 py-2 text-xs text-blue-700 dark:text-blue-300">
          <span>{toastMsg}</span>
          <button
            onClick={() => { onReset(); setShowToast(false); }}
            className="underline whitespace-nowrap hover:text-blue-900 dark:hover:text-blue-100"
          >
            Reset to Default
          </button>
        </div>
      )}

      <div className="space-y-3">
        {FACTOR_KEYS.map((key) => (
          <div key={key} className="space-y-1">
            <div className="flex justify-between text-sm">
              <label htmlFor={`weight-${key}`} className="text-gray-700 dark:text-gray-300 font-medium">
                {FACTOR_LABELS[key]}
              </label>
              <span className="text-gray-900 dark:text-gray-100 font-semibold tabular-nums">
                {weights[key]}%
              </span>
            </div>
            <input
              id={`weight-${key}`}
              type="range"
              min={0}
              max={100}
              step={1}
              value={weights[key]}
              onChange={(e) => handleSliderChange(key, Number(e.target.value))}
              className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-gray-200 dark:bg-gray-600 accent-blue-500 transition-all duration-150"
            />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
        <span className="text-sm text-gray-600 dark:text-gray-400">Weight Sum</span>
        <span className={`text-sm font-bold tabular-nums ${isValid ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
          {weightSum}%{!isValid && ' — must equal 100%'}
        </span>
      </div>
    </div>
  );
}
