import { getManagementModelForTag } from '../../shared/logic';
import type { RuleTag } from '../../shared/types';
import { getTranslations } from '../i18n';
import { triggerHaptic } from '../utils/feedback';

interface WhoDecidesDialProps {
  value: RuleTag;
  onChange: (tag: RuleTag) => void;
  disabled?: boolean;
}

const DIAL_STOPS: Array<{
  tag: RuleTag;
  angle: number;
  colorHex: string;
}> = [
  { tag: 'teacher_sets', angle: -52, colorHex: '#2563EB' },
  { tag: 'we_set_together', angle: 0, colorHex: '#059669' },
  { tag: 'students_decide', angle: 52, colorHex: '#E11D48' },
];

export function WhoDecidesDial({ value, onChange, disabled = false }: WhoDecidesDialProps) {
  const t = getTranslations();
  const activeStop = DIAL_STOPS.find((s) => s.tag === value) ?? DIAL_STOPS[1];
  const modelId = getManagementModelForTag(value);
  const modelInfo = t.models[modelId];

  const handleSelect = (tag: RuleTag) => {
    if (disabled) return;
    triggerHaptic(18);
    onChange(tag);
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Gauge Dial Graphic */}
      <div className="flex flex-col items-center">
        <div className="relative h-28 w-56 overflow-hidden">
          <svg viewBox="0 0 220 120" className="h-full w-full">
            {/* Arc background segments */}
            <path
              d="M 24 105 A 86 86 0 0 1 78 26"
              fill="none"
              stroke="#2563EB"
              strokeWidth="14"
              strokeLinecap="round"
              opacity={value === 'teacher_sets' ? 1 : 0.25}
            />
            <path
              d="M 85 23 A 86 86 0 0 1 135 23"
              fill="none"
              stroke="#059669"
              strokeWidth="14"
              strokeLinecap="round"
              opacity={value === 'we_set_together' ? 1 : 0.25}
            />
            <path
              d="M 142 26 A 86 86 0 0 1 196 105"
              fill="none"
              stroke="#E11D48"
              strokeWidth="14"
              strokeLinecap="round"
              opacity={value === 'students_decide' ? 1 : 0.25}
            />
          </svg>

          {/* Animated Needle */}
          <div
            className="absolute bottom-2 left-1/2 h-16 w-1.5 -translate-x-1/2 origin-bottom rounded-full transition-transform duration-300 ease-out"
            style={{
              backgroundColor: activeStop.colorHex,
              transform: `translateX(-50%) rotate(${activeStop.angle}deg)`,
            }}
          />
          <div
            className="absolute bottom-0 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full border-4 border-white shadow dark:border-slate-900"
            style={{ backgroundColor: activeStop.colorHex }}
          />
        </div>

        {/* 3 Large 48px+ Tap Targets */}
        <div className="mt-3 grid w-full grid-cols-3 gap-2">
          {DIAL_STOPS.map((stop) => {
            const active = stop.tag === value;
            const stopModel = t.models[getManagementModelForTag(stop.tag)];
            return (
              <button
                key={stop.tag}
                type="button"
                disabled={disabled}
                onClick={() => handleSelect(stop.tag)}
                className={`min-h-[52px] rounded-2xl px-2 py-2 text-center text-xs font-extrabold transition-all active:scale-95 ${
                  active
                    ? 'text-white shadow-md'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
                style={active ? { backgroundColor: stop.colorHex } : undefined}
              >
                {stopModel.dialLabel}
              </button>
            );
          })}
        </div>

        {/* Live Model Readout */}
        <div
          className="mt-3 w-full rounded-2xl border p-3.5 transition-colors"
          style={{
            borderColor: `${activeStop.colorHex}55`,
            backgroundColor: `${activeStop.colorHex}12`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-base font-black" style={{ color: activeStop.colorHex }}>
              {modelInfo.name} Model
            </span>
            <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-900/80 dark:text-slate-300">
              {modelInfo.citation}
            </span>
          </div>
          <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            {modelInfo.summary}
          </p>
        </div>
      </div>
    </div>
  );
}
