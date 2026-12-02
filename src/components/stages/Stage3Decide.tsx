import { useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import {
  PHILOSOPHY_THEMES,
  getGroupDecideDialTally,
  getGroupDecideMoveTally,
  getTieBreakerStudentId,
} from '../../../shared/logic';
import type { RoomState, RuleTag, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { triggerHaptic } from '../../utils/feedback';
import { InterpretationBadge } from '../InterpretationBadge';
import { WhoDecidesDial } from '../WhoDecidesDial';

interface Stage3DecideProps {
  room: RoomState;
  me: Student;
  onVoteMove: (choiceId: string) => void;
  onVoteDial: (tag: RuleTag) => void;
  onTieBreak: (field: 'decideMove' | 'decideDial', value: string) => void;
  onNextStage: () => void;
}

export function Stage3Decide({
  room,
  me,
  onVoteMove,
  onVoteDial,
  onTieBreak,
  onNextStage,
}: Stage3DecideProps) {
  const t = getTranslations();
  const [subStep, setSubStep] = useState<'q1' | 'q2'>('q1');
  const theme = PHILOSOPHY_THEMES[me.groupId];

  const moveTally = getGroupDecideMoveTally(room, me.groupId);
  const dialTally = getGroupDecideDialTally(room, me.groupId);
  const tieBreakerId = getTieBreakerStudentId(room, me.groupId, 1);
  const canBreakTie = tieBreakerId === me.id;

  const pickedMove = t.decideMoveOptions.find((m) => m.id === me.decideMoveChoice) ?? null;

  if (subStep === 'q1') {
    return (
      <div className="space-y-4">
        <div
          className="rounded-3xl border-2 bg-white p-4 shadow-sm dark:bg-slate-900"
          style={{ borderColor: theme.hex }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="rounded-full px-3 py-0.5 text-xs font-black text-white"
              style={{ backgroundColor: theme.hex }}
            >
              {t.decideStage.q1Title}
            </span>
            <InterpretationBadge />
          </div>

          <p className="mt-2.5 text-base font-black leading-snug text-slate-900 dark:text-white">
            {t.decideStage.scenarioText}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.decideStage.q1Example}
          </p>

          {/* 4 Ready-Made Options with Live Group Vote Bars */}
          <div className="mt-3.5 space-y-2">
            {t.decideMoveOptions.map((opt) => {
              const selected = me.decideMoveChoice === opt.id;
              const votes = moveTally.counts[opt.id] ?? 0;
              const isWinner = moveTally.winner === opt.id && !moveTally.isTied;
              const pct =
                moveTally.totalVotes > 0
                  ? Math.round((votes / moveTally.totalVotes) * 100)
                  : 0;

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(20);
                    onVoteMove(opt.id);
                  }}
                  className={`relative w-full overflow-hidden rounded-2xl border-2 p-3.5 text-left transition-all active:scale-[0.98] ${
                    selected
                      ? 'text-white shadow-md'
                      : isWinner
                      ? 'border-emerald-400 bg-emerald-50/70 text-slate-900 dark:border-emerald-600 dark:bg-emerald-950/30 dark:text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                  style={
                    selected
                      ? { backgroundColor: theme.hex, borderColor: theme.hex }
                      : undefined
                  }
                >
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5 text-sm font-extrabold">
                      <span className="text-xl leading-none">{opt.emoji}</span>
                      <span>{opt.label}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-black/15 px-2 py-0.5 font-mono text-[11px] font-black">
                        {votes} {t.studentShell.votesLabel}
                      </span>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </div>
                  </div>
                  {!selected && pct > 0 && (
                    <div
                      className="absolute inset-y-0 left-0 opacity-15"
                      style={{ width: `${pct}%`, backgroundColor: theme.hex }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant 1-line Feedback */}
          {pickedMove && (
            <div
              className="mt-3 rounded-2xl border p-3 text-xs font-bold"
              style={{
                borderColor: `${PHILOSOPHY_THEMES[pickedMove.matchesPhilosophy].hex}55`,
                backgroundColor: `${PHILOSOPHY_THEMES[pickedMove.matchesPhilosophy].hex}14`,
              }}
            >
              <span
                className="inline-flex items-center gap-1 font-black"
                style={{ color: PHILOSOPHY_THEMES[pickedMove.matchesPhilosophy].hex }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {pickedMove.feedback}
              </span>
            </div>
          )}

          {/* One-Tap Tie-Breaker if tied */}
          {moveTally.isTied && canBreakTie && (
            <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
              <div className="text-xs font-black text-amber-900 dark:text-amber-200">
                {t.studentShell.breakTie}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {moveTally.tiedOptions.map((optId) => {
                  const opt = t.decideMoveOptions.find((m) => m.id === optId);
                  if (!opt) return null;
                  return (
                    <button
                      key={optId}
                      type="button"
                      onClick={() => onTieBreak('decideMove', optId)}
                      className="min-h-[44px] rounded-xl bg-amber-600 px-3 text-xs font-black text-white"
                    >
                      {opt.emoji} {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(18);
            setSubStep('q2');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-black text-white shadow-md active:scale-[0.98]"
          style={{ backgroundColor: theme.hex }}
        >
          <span>{t.studentShell.nextButton}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    );
  }

  const dialValue: RuleTag =
    me.decideDialChoice ?? dialTally.winner ?? 'we_set_together';

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <span
          className="inline-block rounded-full px-3 py-0.5 text-xs font-black text-white"
          style={{ backgroundColor: theme.hex }}
        >
          {t.decideStage.q2Title}
        </span>
        <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          {t.decideStage.q2Example}
        </p>

        <div className="mt-3">
          <WhoDecidesDial value={dialValue} onChange={onVoteDial} />
        </div>

        {/* Live Group Vote Pills */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[11px] font-extrabold">
          {(['teacher_sets', 'we_set_together', 'students_decide'] as RuleTag[]).map((tag) => (
            <div
              key={tag}
              className="rounded-xl bg-slate-100 px-2 py-1.5 dark:bg-slate-800"
            >
              <div>{t.ruleTags[tag]}</div>
              <div className="font-mono text-indigo-600 dark:text-indigo-400">
                {dialTally.counts[tag] ?? 0} {t.studentShell.votesLabel}
              </div>
            </div>
          ))}
        </div>

        {dialTally.isTied && canBreakTie && (
          <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
            <div className="text-xs font-black text-amber-900 dark:text-amber-200">
              {t.studentShell.breakTie}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {dialTally.tiedOptions.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTieBreak('decideDial', tag)}
                  className="min-h-[44px] rounded-xl bg-amber-600 px-3 text-xs font-black text-white"
                >
                  {t.ruleTags[tag]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSubStep('q1')}
          className="min-h-[54px] rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          Back
        </button>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(20);
            onNextStage();
          }}
          className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 text-base font-black text-white shadow-md active:scale-[0.98]"
          style={{ backgroundColor: theme.hex }}
        >
          <span>{t.decideStage.nextButton}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
