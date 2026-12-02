import { useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import {
  PHILOSOPHY_THEMES,
  getGroupDecideDialTally,
  getGroupDecideMistakeTally,
  getGroupDecideMoveTally,
  getTieBreakerStudentId,
} from '../../../shared/logic';
import type { RoomState, RuleTag, StageId, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { triggerHaptic } from '../../utils/feedback';
import { InterpretationBadge } from '../InterpretationBadge';
import { OptionalWhyNote } from '../OptionalWhyNote';
import { WhoDecidesDial } from '../WhoDecidesDial';

interface Stage3DecideProps {
  room: RoomState;
  me: Student;
  onVoteMove: (choiceId: string) => void;
  onVoteDial: (tag: RuleTag) => void;
  onVoteMistake: (choiceId: string) => void;
  onTieBreak: (field: 'decideMove' | 'decideDial' | 'decideMistake', value: string) => void;
  onSaveNote: (stageId: StageId, text: string) => void;
  onNextStage: () => void;
}

export function Stage3Decide({
  room,
  me,
  onVoteMove,
  onVoteDial,
  onVoteMistake,
  onTieBreak,
  onSaveNote,
  onNextStage,
}: Stage3DecideProps) {
  const t = getTranslations();
  const [subStep, setSubStep] = useState<'q1' | 'q2' | 'q3'>('q1');
  const theme = PHILOSOPHY_THEMES[me.groupId];

  const dialTally = getGroupDecideDialTally(room, me.groupId);
  const mistakeTally = getGroupDecideMistakeTally(room, me.groupId);
  const moveTally = getGroupDecideMoveTally(room, me.groupId);
  const tieBreakerId = getTieBreakerStudentId(room, me.groupId, 1);
  const canBreakTie = tieBreakerId === me.id;

  const pickedMistake = t.decideMistakeOptions.find((m) => m.id === me.decideMistakeChoice) ?? null;
  const pickedMove = t.decideMoveOptions.find((m) => m.id === me.decideMoveChoice) ?? null;

  const dialFeedback: Record<RuleTag, string> = {
    teacher_sets: 'Matches Essentialism: teacher sets clear rules.',
    we_set_together: 'Matches Progressivism / Constructivism: shared rules.',
    students_decide: 'Matches Existentialism: student freedom and choice.',
  };

  if (subStep === 'q1') {
    return (
      <div className="space-y-3">
        <div
          className="rounded-2xl border-2 bg-white p-4 shadow-sm dark:bg-slate-900"
          style={{ borderColor: theme.hex }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="rounded-full px-3 py-0.5 text-xs font-black text-white"
              style={{ backgroundColor: theme.hex }}
            >
              1 / 3 · {t.decideStage.q1Title}
            </span>
            <InterpretationBadge />
          </div>

          <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.decideStage.q1Example}
          </p>

          <div className="mt-3">
            <WhoDecidesDial
              value={me.decideDialChoice ?? 'we_set_together'}
              onChange={(tag) => {
                triggerHaptic(20);
                onVoteDial(tag);
              }}
            />
          </div>

          {me.decideDialChoice && (
            <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/90 p-2.5 text-xs font-bold text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{dialFeedback[me.decideDialChoice]}</span>
              </div>
            </div>
          )}

          {dialTally.isTied && canBreakTie && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-2 text-xs dark:bg-amber-950/40">
              <span className="font-bold text-amber-800 dark:text-amber-300">
                {t.studentShell.breakTie}
              </span>
              {dialTally.tiedOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onTieBreak('decideDial', opt)}
                  className="rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-white"
                >
                  {t.ruleTags[opt]}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(25);
            setSubStep('q2');
          }}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-black text-white shadow-md transition active:scale-[0.98]"
          style={{ backgroundColor: theme.hex }}
        >
          <span>{t.studentShell.nextButton} (2/3)</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    );
  }

  if (subStep === 'q2') {
    return (
      <div className="space-y-3">
        <div
          className="rounded-2xl border-2 bg-white p-4 shadow-sm dark:bg-slate-900"
          style={{ borderColor: theme.hex }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="rounded-full px-3 py-0.5 text-xs font-black text-white"
              style={{ backgroundColor: theme.hex }}
            >
              2 / 3 · {t.decideStage.q2Title}
            </span>
            <InterpretationBadge />
          </div>

          <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.decideStage.q2Example}
          </p>

          <div className="mt-3 space-y-2">
            {t.decideMistakeOptions.map((opt) => {
              const selected = me.decideMistakeChoice === opt.id;
              const votes = mistakeTally.counts[opt.id] ?? 0;
              const isWinner = mistakeTally.winner === opt.id && !mistakeTally.isTied;
              const pct =
                mistakeTally.totalVotes > 0
                  ? Math.round((votes / mistakeTally.totalVotes) * 100)
                  : 0;

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(20);
                    onVoteMistake(opt.id);
                  }}
                  className={`relative w-full overflow-hidden rounded-xl border-2 p-3 text-left transition-all active:scale-[0.98] ${
                    selected
                      ? 'text-white shadow-sm'
                      : isWinner
                      ? 'border-emerald-400 bg-emerald-50/70 text-slate-900 dark:border-emerald-600 dark:bg-emerald-950/30 dark:text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-100'
                  }`}
                  style={selected ? { borderColor: theme.hex, backgroundColor: theme.hex } : undefined}
                >
                  {!selected && pct > 0 && (
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 bg-slate-200/60 dark:bg-slate-700/40"
                      style={{ width: `${pct}%` }}
                    />
                  )}
                  <div className="relative flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <span className="text-lg">{opt.emoji}</span>
                      {opt.label}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-bold opacity-80">
                      {votes > 0 && `${votes} ${t.studentShell.votesLabel}`}
                      {selected && <Check className="h-4 w-4" />}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {pickedMistake && (
            <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/90 p-2.5 text-xs font-bold text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{pickedMistake.feedback}</span>
              </div>
            </div>
          )}

          {mistakeTally.isTied && canBreakTie && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-2 text-xs dark:bg-amber-950/40">
              <span className="font-bold text-amber-800 dark:text-amber-300">
                {t.studentShell.breakTie}
              </span>
              {mistakeTally.tiedOptions.map((optId) => {
                const label = t.decideMistakeOptions.find((m) => m.id === optId)?.label ?? optId;
                return (
                  <button
                    key={optId}
                    type="button"
                    onClick={() => onTieBreak('decideMistake', optId)}
                    className="rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-white"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(25);
            setSubStep('q3');
          }}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-black text-white shadow-md transition active:scale-[0.98]"
          style={{ backgroundColor: theme.hex }}
        >
          <span>{t.studentShell.nextButton} (3/3)</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        className="rounded-2xl border-2 bg-white p-4 shadow-sm dark:bg-slate-900"
        style={{ borderColor: theme.hex }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="rounded-full px-3 py-0.5 text-xs font-black text-white"
            style={{ backgroundColor: theme.hex }}
          >
            3 / 3 · {t.decideStage.q3Title}
          </span>
          <InterpretationBadge />
        </div>

        <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          {t.decideStage.q3Example}
        </p>

        <div className="mt-3 space-y-2">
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
                className={`relative w-full overflow-hidden rounded-xl border-2 p-3 text-left transition-all active:scale-[0.98] ${
                  selected
                    ? 'text-white shadow-sm'
                    : isWinner
                    ? 'border-emerald-400 bg-emerald-50/70 text-slate-900 dark:border-emerald-600 dark:bg-emerald-950/30 dark:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-100'
                }`}
                style={selected ? { borderColor: theme.hex, backgroundColor: theme.hex } : undefined}
              >
                {!selected && pct > 0 && (
                  <div
                    className="pointer-events-none absolute inset-y-0 left-0 bg-slate-200/60 dark:bg-slate-700/40"
                    style={{ width: `${pct}%` }}
                  />
                )}
                <div className="relative flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <span className="text-lg">{opt.emoji}</span>
                    {opt.label}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs font-bold opacity-80">
                    {votes > 0 && `${votes} ${t.studentShell.votesLabel}`}
                    {selected && <Check className="h-4 w-4" />}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {pickedMove && (
          <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/90 p-2.5 text-xs font-bold text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{pickedMove.feedback}</span>
            </div>
          </div>
        )}

        {moveTally.isTied && canBreakTie && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-2 text-xs dark:bg-amber-950/40">
            <span className="font-bold text-amber-800 dark:text-amber-300">
              {t.studentShell.breakTie}
            </span>
            {moveTally.tiedOptions.map((optId) => {
              const label = t.decideMoveOptions.find((m) => m.id === optId)?.label ?? optId;
              return (
                <button
                  key={optId}
                  type="button"
                  onClick={() => onTieBreak('decideMove', optId)}
                  className="rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-white"
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <OptionalWhyNote
        stageId="decide"
        initialText={me.stepNotes?.decide?.text ?? ''}
        onSave={onSaveNote}
      />

      <button
        type="button"
        onClick={() => {
          triggerHaptic(25);
          onNextStage();
        }}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-black text-white shadow-md transition active:scale-[0.98]"
        style={{ backgroundColor: theme.hex }}
      >
        <span>{t.decideStage.nextButton}</span>
        <ArrowRight className="h-5 w-5" />
      </button>
    </div>
  );
}
