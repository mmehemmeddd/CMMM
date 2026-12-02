import { useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { PHILOSOPHY_ORDER, PHILOSOPHY_THEMES } from '../../../shared/logic';
import type { PhilosophyId, RoomState, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { celebrateMilestone, triggerHaptic } from '../../utils/feedback';

interface Stage6ExitProps {
  room: RoomState;
  me: Student;
  onSubmitExitTicket: (mix: Record<PhilosophyId, number>, answers: [string, string, string]) => void;
}

export function Stage6Exit({ room, me, onSubmitExitTicket }: Stage6ExitProps) {
  const t = getTranslations();
  const existing = room.exitTickets[me.id];
  const theme = PHILOSOPHY_THEMES[me.groupId];

  const [subStep, setSubStep] = useState<0 | 1 | 2 | 3>(0); // 0=mix sliders, 1..3=single-choice questions
  const [mix, setMix] = useState<Record<PhilosophyId, number>>(
    existing?.mix ?? {
      essentialism: 50,
      progressivism: 65,
      reconstructionism: 55,
      existentialism: 45,
      constructivism: 75,
    }
  );
  const [answers, setAnswers] = useState<[string, string, string]>(
    existing?.answers ?? ['', '', '']
  );

  const totalMix = Object.values(mix).reduce((sum, n) => sum + n, 0) || 1;

  if (subStep === 0) {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            {t.exitStage.mixTitle}
          </h2>
          <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.exitStage.mixExample}
          </p>

          <div className="mt-3 flex h-4 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            {PHILOSOPHY_ORDER.map((id) => {
              const pct = (mix[id] / totalMix) * 100;
              return (
                <div
                  key={id}
                  style={{ width: `${pct}%`, backgroundColor: PHILOSOPHY_THEMES[id].hex }}
                  className="transition-all duration-150"
                />
              );
            })}
          </div>

          <div className="mt-3 space-y-2.5">
            {PHILOSOPHY_ORDER.map((id) => {
              const pTheme = PHILOSOPHY_THEMES[id];
              const pct = Math.round((mix[id] / totalMix) * 100);
              return (
                <div key={id}>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: pTheme.hex }}
                      />
                      {t.philosophies[id].shortName}
                    </span>
                    <span className="font-mono font-black">{pct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={mix[id]}
                    onChange={(e) =>
                      setMix((prev) => ({ ...prev, [id]: Number(e.target.value) }))
                    }
                    style={{ accentColor: pTheme.hex }}
                    className="h-10 w-full cursor-pointer"
                  />
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(18);
            onSubmitExitTicket(mix, answers);
            setSubStep(1);
          }}
          className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-black text-white shadow-md active:scale-[0.98]"
          style={{ backgroundColor: theme.hex }}
        >
          <span>{t.exitStage.nextButton}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    );
  }

  const qIdx = (subStep - 1) as 0 | 1 | 2;
  const qObj = t.exitQuestions[qIdx];
  const isLast = subStep === 3;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <span
          className="inline-block rounded-full px-3 py-0.5 text-xs font-black text-white"
          style={{ backgroundColor: theme.hex }}
        >
          Q{subStep}/3
        </span>
        <h2 className="mt-2 text-lg font-black text-slate-900 dark:text-white">
          {qObj.question}
        </h2>
        <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          {qObj.example}
        </p>

        <div className="mt-3 space-y-2">
          {qObj.options.map((opt) => {
            const selected = answers[qIdx] === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  triggerHaptic(18);
                  const nextAns = [...answers] as [string, string, string];
                  nextAns[qIdx] = opt.id;
                  setAnswers(nextAns);
                  onSubmitExitTicket(mix, nextAns);
                }}
                className={`flex min-h-[54px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-2.5 text-left text-sm font-extrabold transition-all active:scale-[0.98] ${
                  selected
                    ? 'text-white shadow-md'
                    : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                }`}
                style={
                  selected
                    ? { backgroundColor: theme.hex, borderColor: theme.hex }
                    : undefined
                }
              >
                <span className="text-xl leading-none">{opt.emoji}</span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {me.exitTicketSubmitted && isLast && (
          <div className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-emerald-100 p-3 text-xs font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {t.exitStage.savedBanner}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSubStep((subStep - 1) as 0 | 1 | 2)}
          className="min-h-[54px] rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          Back
        </button>
        {isLast ? (
          <button
            type="button"
            onClick={() => {
              onSubmitExitTicket(mix, answers);
              celebrateMilestone();
            }}
            className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-base font-black text-white shadow-md active:scale-[0.98]"
          >
            <Sparkles className="h-5 w-5" />
            {t.exitStage.submitButton}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(18);
              setSubStep((subStep + 1) as 2 | 3);
            }}
            className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 text-base font-black text-white shadow-md active:scale-[0.98]"
            style={{ backgroundColor: theme.hex }}
          >
            <span>{t.exitStage.nextButton}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
