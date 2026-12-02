import { PHILOSOPHY_THEMES } from '../../shared/logic';
import type { ReactionEvent } from '../../shared/types';

const EMOJI_MAP = {
  clap: '👏',
  idea: '💡',
  question: '❓',
} as const;

export function FloatingReactions({ events }: { events: ReactionEvent[] }) {
  if (events.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center overflow-hidden px-4"
      aria-hidden="true"
    >
      <div className="relative h-64 w-full max-w-md">
        {events.map((ev, idx) => {
          const leftPercent = 12 + ((idx * 23) % 76);
          const color = PHILOSOPHY_THEMES[ev.groupId]?.hex ?? '#4F46E5';
          return (
            <div
              key={ev.id}
              style={{ left: `${leftPercent}%` }}
              className="animate-float-up absolute bottom-0 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-sm font-bold shadow-lg ring-1 ring-slate-200 dark:bg-slate-800/95 dark:ring-slate-700"
            >
              <span className="text-lg leading-none">{EMOJI_MAP[ev.type]}</span>
              <span className="max-w-[90px] truncate text-xs" style={{ color }}>
                {ev.studentName}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
