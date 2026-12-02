import { useState } from 'react';
import { ArrowRight, Check, Gamepad2 } from 'lucide-react';
import {
  PHILOSOPHY_THEMES,
  getGroupBuildRiskTally,
  getGroupBuildRulesSummary,
  getGroupRuleTagTally,
  getTieBreakerStudentId,
} from '../../../shared/logic';
import type { PhilosophyId, RoomState, RuleTag, StageId, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { celebrateMilestone, triggerHaptic } from '../../utils/feedback';
import { InterpretationBadge } from '../InterpretationBadge';
import { OptionalWhyNote } from '../OptionalWhyNote';
import { QuickFireGame } from '../QuickFireGame';

interface Stage4BuildProps {
  room: RoomState;
  me: Student;
  clockOffsetMs: number;
  onSelectRules: (ruleIds: string[]) => void;
  onVoteRuleTag: (ruleId: string, tag: RuleTag) => void;
  onVoteRisk: (riskId: string) => void;
  onTieBreak: (
    field: 'buildRisk' | 'buildRuleTag',
    value: string,
    ruleId?: string
  ) => void;
  onQuickFireAnswer: (choice: PhilosophyId) => void;
  onSaveNote: (stageId: StageId, text: string) => void;
  onNextStage: () => void;
}

const TAG_OPTIONS: RuleTag[] = ['teacher_sets', 'we_set_together', 'students_decide'];

export function Stage4Build({
  room,
  me,
  clockOffsetMs,
  onSelectRules,
  onVoteRuleTag,
  onVoteRisk,
  onTieBreak,
  onQuickFireAnswer,
  onSaveNote,
  onNextStage,
}: Stage4BuildProps) {
  const t = getTranslations();
  const [subStep, setSubStep] = useState<'rules' | 'tags' | 'risk'>('rules');
  const [showBonus, setShowBonus] = useState(false);
  const [bonusPick, setBonusPick] = useState<string | null>(null);

  const theme = PHILOSOPHY_THEMES[me.groupId];
  const rulesSummary = getGroupBuildRulesSummary(room, me.groupId);
  const riskTally = getGroupBuildRiskTally(room, me.groupId);
  const tieBreakerId = getTieBreakerStudentId(room, me.groupId, 2);
  const canBreakTie = tieBreakerId === me.id;

  const chosenRuleIds =
    rulesSummary.topRules.length > 0 ? rulesSummary.topRules : me.buildRuleChoices;

  const toggleRule = (ruleId: string) => {
    triggerHaptic(18);
    const current = me.buildRuleChoices;
    if (current.includes(ruleId)) {
      onSelectRules(current.filter((id) => id !== ruleId));
    } else if (current.length < 3) {
      const next = [...current, ruleId];
      onSelectRules(next);
      if (next.length === 3) {
        celebrateMilestone([theme.hex]);
      }
    }
  };

  if (subStep === 'rules') {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="rounded-full px-3 py-0.5 text-xs font-black text-white"
              style={{ backgroundColor: theme.hex }}
            >
              {t.buildStage.q1Title}
            </span>
            <div className="flex items-center gap-1.5">
              <InterpretationBadge />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-black dark:bg-slate-800">
                {me.buildRuleChoices.length}/3
              </span>
            </div>
          </div>

          <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.buildStage.q1Example}
          </p>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {t.readyRules.map((rule) => {
              const selected = me.buildRuleChoices.includes(rule.id);
              const votes = rulesSummary.counts[rule.id] ?? 0;
              const inTop3 = rulesSummary.topRules.includes(rule.id);
              const disabled = !selected && me.buildRuleChoices.length >= 3;

              return (
                <button
                  key={rule.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleRule(rule.id)}
                  className={`flex min-h-[56px] items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 text-left text-sm font-extrabold transition-all active:scale-[0.98] disabled:opacity-45 ${
                    selected
                      ? 'text-white shadow-md'
                      : inTop3
                      ? 'border-emerald-400 bg-emerald-50/70 text-slate-900 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                  style={
                    selected
                      ? { backgroundColor: theme.hex, borderColor: theme.hex }
                      : undefined
                  }
                >
                  <span className="flex items-center gap-2">
                    <span className="text-lg leading-none">{rule.emoji}</span>
                    <span>{rule.text}</span>
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    {votes > 0 && (
                      <span className="rounded-full bg-black/15 px-2 py-0.5 font-mono text-[11px] font-black">
                        {votes}
                      </span>
                    )}
                    {selected && <Check className="h-4 w-4" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(18);
            setSubStep('tags');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-black text-white shadow-md active:scale-[0.98]"
          style={{ backgroundColor: theme.hex }}
        >
          <span>{t.buildStage.nextToTag}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    );
  }

  if (subStep === 'tags') {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span
            className="inline-block rounded-full px-3 py-0.5 text-xs font-black text-white"
            style={{ backgroundColor: theme.hex }}
          >
            {t.buildStage.q2Title}
          </span>
          <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.buildStage.q2Example}
          </p>

          {chosenRuleIds.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-center text-sm font-bold text-slate-500 dark:bg-slate-800">
              Go back and tap up to 3 rules first.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {chosenRuleIds.map((ruleId, idx) => {
                const ruleObj = t.readyRules.find((r) => r.id === ruleId);
                if (!ruleObj) return null;
                const tagTally = getGroupRuleTagTally(
                  room,
                  me.groupId,
                  ruleId,
                  ruleObj.defaultTag
                );
                const myTag = me.buildRuleTagVotes[ruleId];

                return (
                  <div
                    key={ruleId}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60"
                  >
                    <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs text-white"
                        style={{ backgroundColor: theme.hex }}
                      >
                        {idx + 1}
                      </span>
                      <span>
                        {ruleObj.emoji} {ruleObj.text}
                      </span>
                    </div>

                    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                      {TAG_OPTIONS.map((tag) => {
                        const active = myTag === tag;
                        const votes = tagTally.counts[tag] ?? 0;
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => {
                              triggerHaptic(16);
                              onVoteRuleTag(ruleId, tag);
                            }}
                            className={`min-h-[48px] rounded-xl px-1.5 py-1 text-[11px] font-extrabold transition-all ${
                              active
                                ? 'bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900'
                                : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
                            }`}
                          >
                            <div>{t.ruleTags[tag]}</div>
                            {votes > 0 && (
                              <div className="font-mono text-[10px] opacity-75">{votes}</div>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {tagTally.isTied && canBreakTie && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-black text-amber-700">
                          {t.studentShell.breakTie}
                        </span>
                        {tagTally.tiedOptions.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => onTieBreak('buildRuleTag', tag, ruleId)}
                            className="min-h-[36px] rounded-lg bg-amber-600 px-2.5 text-[11px] font-black text-white"
                          >
                            {t.ruleTags[tag]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubStep('rules')}
            className="min-h-[54px] rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(18);
              setSubStep('risk');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 text-base font-black text-white shadow-md active:scale-[0.98]"
            style={{ backgroundColor: theme.hex }}
          >
            <span>{t.buildStage.nextToRisk}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-amber-200 bg-white p-4 shadow-sm dark:border-amber-900/50 dark:bg-slate-900">
        <span
          className="inline-block rounded-full px-3 py-0.5 text-xs font-black text-white"
          style={{ backgroundColor: theme.hex }}
        >
          {t.buildStage.q3Title}
        </span>
        <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          {t.buildStage.q3Example}
        </p>

        <div className="mt-3 space-y-2">
          {t.readyRisks.map((risk) => {
            const selected = me.buildRiskChoice === risk.id;
            const votes = riskTally.counts[risk.id] ?? 0;
            const isWinner = riskTally.winner === risk.id && !riskTally.isTied;
            return (
              <button
                key={risk.id}
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  onVoteRisk(risk.id);
                }}
                className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-2.5 text-left transition-all active:scale-[0.98] ${
                  selected
                    ? 'border-amber-500 bg-amber-500 text-white shadow-md'
                    : isWinner
                    ? 'border-emerald-400 bg-emerald-50/60 text-slate-900 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xl leading-none">{risk.emoji}</span>
                  <div>
                    <div className="text-sm font-black">{risk.label}</div>
                    <div
                      className={`text-xs ${
                        selected ? 'text-amber-50' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {risk.hint}
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-black/15 px-2.5 py-0.5 font-mono text-xs font-black">
                  {votes}
                </span>
              </button>
            );
          })}
        </div>

        {riskTally.isTied && canBreakTie && (
          <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
            <div className="text-xs font-black text-amber-900 dark:text-amber-200">
              {t.studentShell.breakTie}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {riskTally.tiedOptions.map((rid) => {
                const rObj = t.readyRisks.find((r) => r.id === rid);
                if (!rObj) return null;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => onTieBreak('buildRisk', rid)}
                    className="min-h-[44px] rounded-xl bg-amber-600 px-3 text-xs font-black text-white"
                  >
                    {rObj.emoji} {rObj.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {me.buildRiskChoice && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/90 p-2.5 text-xs font-bold text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
            <span>{t.readyRisks.find((r) => r.id === me.buildRiskChoice)?.hint}</span>
            <InterpretationBadge />
          </div>
        )}
      </div>

      <OptionalWhyNote
        stageId="build"
        initialText={me.stepNotes?.build?.text ?? ''}
        onSave={onSaveNote}
      />

      {/* Optional Bonus Mini-Games Toggle */}
      <button
        type="button"
        onClick={() => setShowBonus((b) => !b)}
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 text-xs font-black text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200"
      >
        <Gamepad2 className="h-4 w-4" />
        {showBonus ? t.buildStage.hideBonus : t.buildStage.bonusButton}
      </button>

      {showBonus && (
        <div className="space-y-4">
          {/* Quick Match Mini-Game */}
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-black">Which move matches?</span>
              <InterpretationBadge />
            </div>
            <div className="space-y-2">
              {t.decideMoveOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBonusPick(opt.id)}
                  className={`min-h-[48px] w-full rounded-xl border px-3 py-2 text-left text-xs font-bold ${
                    bonusPick === opt.id
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  {opt.emoji} {opt.label}
                </button>
              ))}
            </div>
            {bonusPick && (
              <p className="mt-2 rounded-xl bg-indigo-50 p-2.5 text-xs font-bold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">
                {t.decideMoveOptions.find((m) => m.id === bonusPick)?.feedback}
              </p>
            )}
          </div>

          <QuickFireGame
            room={room}
            studentId={me.id}
            clockOffsetMs={clockOffsetMs}
            onAnswer={onQuickFireAnswer}
          />
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSubStep('tags')}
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
          <span>{t.buildStage.nextToShare}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
