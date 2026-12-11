import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { clampSafe } from '../utils/calculations';

interface ParamSliderInputProps {
  label: string;
  value: number;
  onChange: (val: number) => void;
  min: number;
  max: number;
  step?: number;
  unit: string;
  tooltip?: string;
  accent?: 'emerald' | 'cyan';
  id: string;
}

export const ParamSliderInput: React.FC<ParamSliderInputProps> = ({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  tooltip,
  accent = 'emerald',
  id,
}) => {
  const [showTip, setShowTip] = useState(false);

  const safeValue = clampSafe(value, min, max);
  const pct = max > min ? ((safeValue - min) / (max - min)) * 100 : 0;

  const trackFill =
    accent === 'cyan'
      ? `linear-gradient(to right, #06b6d4 0%, #06b6d4 ${pct}%, transparent ${pct}%, transparent 100%)`
      : `linear-gradient(to right, #10b981 0%, #10b981 ${pct}%, transparent ${pct}%, transparent 100%)`;

  const accentText =
    accent === 'cyan'
      ? 'text-cyan-600 dark:text-cyan-400'
      : 'text-emerald-600 dark:text-emerald-400';

  const focusRing =
    accent === 'cyan'
      ? 'focus:border-cyan-500 focus:ring-cyan-500/20'
      : 'focus:border-emerald-500 focus:ring-emerald-500/20';

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      onChange(min);
      return;
    }
    const parsed = parseFloat(raw);
    if (!Number.isNaN(parsed)) {
      onChange(clampSafe(parsed, min, max));
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <label
            htmlFor={id}
            className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-snug"
          >
            {label}
          </label>
          {tooltip && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowTip((prev) => !prev)}
                onMouseEnter={() => setShowTip(true)}
                onMouseLeave={() => setShowTip(false)}
                onBlur={() => setShowTip(false)}
                aria-label={tooltip}
                className="p-0.5 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
              {showTip && (
                <div
                  role="tooltip"
                  className="absolute z-30 bottom-full start-0 mb-2 w-64 p-2.5 text-xs leading-relaxed rounded-lg bg-slate-900 text-slate-100 dark:bg-slate-800 dark:text-slate-100 border border-slate-700 shadow-lg pointer-events-none"
                >
                  {tooltip}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center shrink-0">
          <input
            id={id}
            type="number"
            min={min}
            max={max}
            step={step}
            value={Number.isFinite(value) ? value : min}
            onChange={handleNumberChange}
            dir="ltr"
            className={`w-24 px-2.5 py-1.5 text-right text-sm font-mono font-semibold bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 transition-colors ${focusRing}`}
          />
          <span className="ms-1.5 text-xs font-mono text-slate-500 dark:text-slate-400 min-w-[3rem] whitespace-nowrap">
            {unit}
          </span>
        </div>
      </div>

      <div className="relative flex items-center" dir="ltr">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={safeValue}
          onChange={(e) => onChange(clampSafe(parseFloat(e.target.value), min, max))}
          aria-label={label}
          style={{ backgroundImage: trackFill }}
          className={`me-slider w-full bg-slate-200 dark:bg-slate-800 ${accentText}`}
        />
      </div>
    </div>
  );
};
