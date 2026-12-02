import { useEffect, useState } from 'react';
import { computeRemainingMs } from '../../shared/logic';
import type { TimerState } from '../../shared/types';

export function formatMs(ms: number): string {
  const totalSec = Math.ceil(Math.max(0, ms) / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function useServerTimer(timer: TimerState, clockOffsetMs: number) {
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    computeRemainingMs(timer, Date.now() + clockOffsetMs)
  );

  useEffect(() => {
    const update = () => {
      setRemainingMs(computeRemainingMs(timer, Date.now() + clockOffsetMs));
    };
    update();

    if (timer.status !== 'running') return;
    const id = window.setInterval(update, 100);
    return () => window.clearInterval(id);
  }, [timer, clockOffsetMs]);

  const progress = timer.durationMs > 0
    ? Math.max(0, Math.min(1, remainingMs / timer.durationMs))
    : 0;

  return {
    remainingMs,
    progress,
    formatted: formatMs(remainingMs),
  };
}
