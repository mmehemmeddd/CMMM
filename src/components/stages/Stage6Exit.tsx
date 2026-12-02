import { useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { PHILOSOPHY_ORDER, PHILOSOPHY_THEMES } from '../../../shared/logic';
import type { PhilosophyId, RoomState, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { celebrateMilestone } from '../../utils/feedback';

interface Stage6ExitProps {
  room: RoomState;
  me: Student;
  onSubmitExitTicket: (mix: Record<PhilosophyId, number>, prompts: [string, string, string]) => void;
}

export function Stage6Exit({ room, me, onSubmitExitTicket }: Stage6ExitProps) {
  const t = getTranslations();
  const existing = room.exitTickets[me.id];

  const [mix, setMix] = useState<Record<PhilosophyId, number>>(
    existing?.mix ?? {
      essentialism: 50,
      progressivism: 65,
      reconstructionism: 55,
      existentialism: 45,
      constructivism: 75,
    }
  );
  const [prompts, setPrompts] = useState<[string, string, string]>(
    existing?.prompts ?? ['', '', '']
  );

  const totalMix = Object.values(mix).reduce((sum, n) => sum + n, 0) || 1;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitExitTicket(mix, prompts);
    celebrateMilestone();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-black text-slate-900 dark:text-white">
          {t.exitStage.title}
        </h2>
        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          {t.exitStage.subtitle}
        </p>

        {/* Live Proportional Mix Bar */}
        <div className="mt-4 flex h-5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          {PHILOSOPHY_ORDER.map((id) => {
            const pct = (mix[id] / totalMix) * 100;
            return (
              <div
                key={id}
                style={{ width: `${pct}%`, backgroundColor: PHILOSOPHY_THEMES[id].hex }}
                className="transition-all duration-150"
                title={`${t.philosophies[id].shortName}: ${Math.round(pct)}%`}
              />
            );
          })}
        </div>

        {/* 5 Sliders */}
        <div className="mt-4 space-y-3.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.exitStage.slidersHeading}
          </div>
          {PHILOSOPHY_ORDER.map((id) => {
            const theme = PHILOSOPHY_THEMES[id];
            const pct = Math.round((mix[id] / totalMix) * 100);
            return (
              <div key={id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: theme.hex }}
                    />
                    {t.philosophies[id].name}
                  </span>
                  <span className="font-mono font-extrabold tabular-nums">
                    {mix[id]} ({pct}%)
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={mix[id]}
                  onChange={(e) =>
                    setMix((prev) => ({ ...prev, [id]: Number(e.target.value) }))
                  }
                  style={{ accentColor: theme.hex }}
                  className="h-10 w-full cursor-pointer"
                />
              </div>
            );
          })}
        </div>

        {/* 3 Sentence-Completion Prompts */}
        <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.exitStage.promptsHeading}
          </div>
          {t.exitStage.prompts.map((p, idx) => (
            <div key={p.label} className="space-y-1">
              <label className="block text-sm font-bold text-slate-800 dark:text-slate-100">
                {p.question}
              </label>
              <input
                type="text"
                value={prompts[idx]}
                onChange={(e) => {
                  const next = [...prompts] as [string, string, string];
                  next[idx] = e.target.value;
                  setPrompts(next);
                }}
                placeholder={p.placeholder}
                className="min-h-[48px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          className="mt-5 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 text-base font-black text-white shadow-md hover:bg-indigo-500 active:scale-98"
        >
          <Sparkles className="h-5 w-5" />
          {t.exitStage.submitButton}
        </button>

        {me.exitTicketSubmitted && (
          <div className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-emerald-100 p-3 text-sm font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {t.exitStage.submittedBanner}
          </div>
        )}
      </div>
    </form>
  );
}
