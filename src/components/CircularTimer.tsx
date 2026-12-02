import type { TimerState } from '../../shared/types';
import { useServerTimer } from '../hooks/useServerTimer';
import { getTranslations } from '../i18n';

interface CircularTimerProps {
  timer: TimerState;
  clockOffsetMs: number;
  accentHex?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CircularTimer({
  timer,
  clockOffsetMs,
  accentHex = '#4F46E5',
  size = 'md',
}: CircularTimerProps) {
  const t = getTranslations();
  const { remainingMs, progress, formatted } = useServerTimer(timer, clockOffsetMs);

  const dims =
    size === 'lg'
      ? { box: 148, stroke: 10, textClass: 'text-3xl' }
      : size === 'sm'
      ? { box: 72, stroke: 6, textClass: 'text-base' }
      : { box: 104, stroke: 8, textClass: 'text-xl' };

  const radius = (dims.box - dims.stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const isLow = timer.status === 'running' && remainingMs <= 15_000;
  const isCritical = timer.status === 'running' && remainingMs <= 5_000;
  const ringColor = isCritical
    ? '#E11D48'
    : isLow
    ? '#D97706'
    : timer.status === 'ended'
    ? '#64748B'
    : accentHex;

  const statusLabel =
    timer.status === 'running'
      ? t.timer.running
      : timer.status === 'paused'
      ? t.timer.paused
      : timer.status === 'ended'
      ? t.timer.ended
      : t.timer.idle;

  return (
    <div className="inline-flex flex-col items-center gap-1 select-none" aria-live="polite">
      <div
        className={`relative flex items-center justify-center ${isCritical ? 'animate-pulse' : ''}`}
        style={{ width: dims.box, height: dims.box }}
      >
        <svg width={dims.box} height={dims.box} className="-rotate-90">
          <circle
            cx={dims.box / 2}
            cy={dims.box / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={dims.stroke}
            className="text-slate-200 dark:text-slate-700"
          />
          <circle
            cx={dims.box / 2}
            cy={dims.box / 2}
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth={dims.stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-150 ease-linear"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`font-mono font-extrabold tracking-tight tabular-nums ${dims.textClass}`}>
            {formatted}
          </span>
          {size !== 'sm' && (
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {statusLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
