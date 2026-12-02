import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Flame, Timer, XCircle } from 'lucide-react';
import { PHILOSOPHY_ORDER, PHILOSOPHY_THEMES } from '../../shared/logic';
import type { PhilosophyId, RoomState } from '../../shared/types';
import { getTranslations } from '../i18n';
import { celebrateMilestone, triggerHaptic } from '../utils/feedback';

interface QuickFireGameProps {
  room: RoomState;
  studentId?: string;
  clockOffsetMs: number;
  onAnswer?: (choice: PhilosophyId) => void;
}

export function QuickFireGame({
  room,
  studentId,
  clockOffsetMs,
  onAnswer,
}: QuickFireGameProps) {
  const t = getTranslations();
  const qf = room.quickFire;
  const question = t.quickFireQuestions[qf.questionIndex] ?? t.quickFireQuestions[0];

  const [msLeft, setMsLeft] = useState<number>(qf.durationMs);
  const [celebratedKey, setCelebratedKey] = useState<string>('');

  useEffect(() => {
    if (!qf.active || qf.startedAtServerMs === null) {
      setMsLeft(0);
      return;
    }
    const tick = () => {
      const elapsed = Date.now() + clockOffsetMs - (qf.startedAtServerMs ?? 0);
      setMsLeft(Math.max(0, qf.durationMs - elapsed));
    };
    tick();
    const id = window.setInterval(tick, 80);
    return () => window.clearInterval(id);
  }, [qf.active, qf.startedAtServerMs, qf.durationMs, clockOffsetMs]);

  const myAnswer = studentId ? qf.answers[studentId] : undefined;
  const isExpired = qf.active && msLeft <= 0;

  useEffect(() => {
    if (!qf.revealed || !myAnswer) return;
    const key = `${qf.questionIndex}:${myAnswer.answeredAtServerMs}`;
    if (celebratedKey === key) return;
    setCelebratedKey(key);
    if (myAnswer.correct) {
      celebrateMilestone([PHILOSOPHY_THEMES[question.answer].hex]);
    } else {
      triggerHaptic(50);
    }
  }, [qf.revealed, qf.questionIndex, myAnswer, celebratedKey, question.answer]);

  const leaderboard = PHILOSOPHY_ORDER.map((id) => ({
    id,
    name: t.philosophies[id].shortName,
    hex: PHILOSOPHY_THEMES[id].hex,
    score: room.groups[id]?.quickFireScore ?? 0,
  })).sort((a, b) => b.score - a.score);

  const maxScore = Math.max(100, leaderboard[0]?.score ?? 100);
  const myGroupId = studentId ? room.students[studentId]?.groupId : undefined;

  return (
    <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            <Flame className="h-3.5 w-3.5" />
            {t.quickFire.title}
          </div>
          <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.quickFire.speedCapNote}
          </p>
        </div>
        {(qf.active || qf.revealed) && (
          <span className="rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {t.quickFire.questionProgress} {qf.questionIndex + 1}/{t.quickFireQuestions.length}
          </span>
        )}
      </div>

      {!qf.active && !qf.revealed ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
          {t.quickFire.waitingForHost}
        </div>
      ) : (
        <div className="space-y-3">
          {/* 10-second bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <Timer className="h-3.5 w-3.5" />
                {qf.revealed
                  ? t.quickFire.revealAnswer
                  : isExpired
                  ? t.quickFire.timeUp
                  : `${Math.ceil(msLeft / 1000)}${t.quickFire.secondsLeft}`}
              </span>
              {myAnswer && !qf.revealed && (
                <span className="text-indigo-600 dark:text-indigo-400">{t.quickFire.answered}</span>
              )}
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-[width] duration-100 ease-linear"
                style={{
                  width: qf.active ? `${Math.max(0, Math.min(100, (msLeft / qf.durationMs) * 100))}%` : '0%',
                }}
              />
            </div>
          </div>

          {/* Quote prompt */}
          <blockquote className="rounded-2xl bg-indigo-50/90 p-4 text-base font-bold leading-snug text-slate-900 dark:bg-indigo-950/50 dark:text-white">
            {question.quote}
          </blockquote>

          {/* 5 Philosophy Tap Buttons */}
          {onAnswer && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PHILOSOPHY_ORDER.map((id) => {
                const theme = PHILOSOPHY_THEMES[id];
                const isSelected = myAnswer?.choice === id;
                const isCorrectAnswer = qf.revealed && question.answer === id;
                const isWrongSelected = qf.revealed && isSelected && !myAnswer?.correct;
                const disabled = !qf.active || Boolean(myAnswer) || isExpired;

                return (
                  <button
                    key={id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      triggerHaptic(20);
                      onAnswer(id);
                    }}
                    className={`flex min-h-[52px] items-center justify-between rounded-2xl border-2 px-4 py-2.5 text-left text-sm font-extrabold transition-all active:scale-98 ${
                      isCorrectAnswer
                        ? 'border-emerald-500 bg-emerald-500 text-white shadow-md'
                        : isWrongSelected
                        ? 'border-rose-500 bg-rose-500 text-white'
                        : isSelected
                        ? 'text-white shadow-md'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 disabled:opacity-65 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                    }`}
                    style={
                      isSelected && !qf.revealed
                        ? { backgroundColor: theme.hex, borderColor: theme.hex }
                        : !isCorrectAnswer && !isWrongSelected
                        ? { borderLeftWidth: 6, borderLeftColor: theme.hex }
                        : undefined
                    }
                  >
                    <span>{t.philosophies[id].shortName}</span>
                    {isCorrectAnswer && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                    {isWrongSelected && <XCircle className="h-5 w-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {qf.revealed && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm dark:border-emerald-800 dark:bg-emerald-950/60">
              <div className="font-extrabold text-emerald-900 dark:text-emerald-200">
                {t.philosophies[question.answer].name} — {question.clue}
              </div>
              {myAnswer && (
                <div className="mt-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  {myAnswer.correct
                    ? `${t.quickFire.correctToast} +${myAnswer.pointsAwarded} ${t.quickFire.pointsLabel}`
                    : `${t.quickFire.wrongToast} +0 ${t.quickFire.pointsLabel}`}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Group Leaderboard */}
      <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Award className="h-4 w-4 text-amber-500" />
          {t.quickFire.leaderboardTitle}
        </div>
        <div className="space-y-2">
          {leaderboard.map((entry, idx) => {
            const widthPct = Math.max(4, Math.round((entry.score / maxScore) * 100));
            const isMine = entry.id === myGroupId;
            return (
              <div key={entry.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5">
                    <span className="w-4 text-slate-400">#{idx + 1}</span>
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.hex }}
                    />
                    <span className={isMine ? 'underline decoration-2 underline-offset-2' : ''}>
                      {entry.name}
                    </span>
                  </span>
                  <span className="font-mono font-extrabold tabular-nums">
                    {entry.score} {t.quickFire.pointsLabel}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${widthPct}%`, backgroundColor: entry.hex }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
