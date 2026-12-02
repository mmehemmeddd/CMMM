import { useEffect, useState } from 'react';
import { ArrowRight, Expand, Minimize2, Star } from 'lucide-react';
import {
  PHILOSOPHY_ORDER,
  PHILOSOPHY_THEMES,
  REACTION_COOLDOWN_MS,
  getGroupBuildRiskTally,
  getGroupBuildRulesSummary,
  getGroupNumber,
  getGroupRuleTagTally,
} from '../../../shared/logic';
import type { PhilosophyId, ReactionType, RoomState, StageId, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { triggerHaptic } from '../../utils/feedback';
import { OptionalWhyNote } from '../OptionalWhyNote';

interface Stage5ShareProps {
  room: RoomState;
  me: Student;
  onRatePresentation: (targetGroupId: PhilosophyId, stars: number) => void;
  onSendReaction: (reaction: ReactionType) => void;
  onSaveNote: (stageId: StageId, text: string) => void;
  onNextStage: () => void;
}

export function Stage5Share({
  room,
  me,
  onRatePresentation,
  onSendReaction,
  onSaveNote,
  onNextStage,
}: Stage5ShareProps) {
  const t = getTranslations();
  const myPhil = t.philosophies[me.groupId];
  const myTheme = PHILOSOPHY_THEMES[me.groupId];

  const rulesSummary = getGroupBuildRulesSummary(room, me.groupId);
  const riskTally = getGroupBuildRiskTally(room, me.groupId);
  const riskObj = t.readyRisks.find((r) => r.id === riskTally.winner);

  const defaultTarget: PhilosophyId =
    room.activePresenterGroupId && room.activePresenterGroupId !== me.groupId
      ? room.activePresenterGroupId
      : PHILOSOPHY_ORDER.find((id) => id !== me.groupId) ?? 'essentialism';

  const [listenTarget, setListenTarget] = useState<PhilosophyId>(defaultTarget);
  const [fullScreenCard, setFullScreenCard] = useState(false);
  const [cooldownMs, setCooldownMs] = useState(0);

  const existingRating = room.ratings[`${me.id}:${listenTarget}`];

  useEffect(() => {
    if (room.activePresenterGroupId && room.activePresenterGroupId !== me.groupId) {
      setListenTarget(room.activePresenterGroupId);
    }
  }, [room.activePresenterGroupId, me.groupId]);

  useEffect(() => {
    if (cooldownMs <= 0) return;
    const id = window.setInterval(() => {
      setCooldownMs((prev) => Math.max(0, prev - 100));
    }, 100);
    return () => window.clearInterval(id);
  }, [cooldownMs]);

  const handleReaction = (type: ReactionType) => {
    if (cooldownMs > 0) return;
    triggerHaptic(16);
    setCooldownMs(REACTION_COOLDOWN_MS);
    onSendReaction(type);
  };

  return (
    <div className="space-y-4">
      {/* Read-Only Full-Screen Group Present Card */}
      <div
        className={`${
          fullScreenCard
            ? 'fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto p-6 text-white'
            : 'rounded-3xl p-5 text-white shadow-lg'
        }`}
        style={{
          background: `linear-gradient(145deg, ${myTheme.hex}, ${myTheme.hexDark})`,
        }}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase">
              {t.shareStage.presentBadge}
            </span>
            <button
              type="button"
              onClick={() => setFullScreenCard((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/20 px-3 text-xs font-extrabold text-white active:scale-95"
            >
              {fullScreenCard ? (
                <>
                  <Minimize2 className="h-4 w-4" />
                  {t.shareStage.exitFullScreen}
                </>
              ) : (
                <>
                  <Expand className="h-4 w-4" />
                  {t.shareStage.fullScreen}
                </>
              )}
            </button>
          </div>

          <h2 className={`mt-3 font-black tracking-tight ${fullScreenCard ? 'text-4xl' : 'text-2xl'}`}>
            Group {getGroupNumber(me.groupId)} · {myPhil.name}
          </h2>

          {/* 3 Most-Voted Rules */}
          <div className="mt-4 rounded-2xl bg-black/20 p-4">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/75">
              {t.shareStage.rulesTitle}
            </div>
            {rulesSummary.topRules.length === 0 ? (
              <p className="mt-1 text-sm text-white/80">No rules picked yet.</p>
            ) : (
              <ol className="mt-2 space-y-2">
                {rulesSummary.topRules.map((ruleId, idx) => {
                  const rObj = t.readyRules.find((r) => r.id === ruleId);
                  if (!rObj) return null;
                  const tagTally = getGroupRuleTagTally(
                    room,
                    me.groupId,
                    ruleId,
                    rObj.defaultTag
                  );
                  return (
                    <li key={ruleId} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/25 text-xs font-black">
                        {idx + 1}
                      </span>
                      <div>
                        <div className={`font-black ${fullScreenCard ? 'text-xl' : 'text-sm'}`}>
                          {rObj.emoji} {rObj.text}
                        </div>
                        <span className="inline-block rounded bg-white/15 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                          {t.ruleTags[tagTally.winner ?? rObj.defaultTag]}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Most-Voted Risk */}
          <div className="mt-3 rounded-2xl bg-black/20 p-4">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/75">
              {t.shareStage.riskTitle}
            </div>
            <p className={`mt-1 font-black ${fullScreenCard ? 'text-2xl' : 'text-base'}`}>
              {riskObj ? `${riskObj.emoji} ${riskObj.label}` : 'No risk picked yet.'}
            </p>
          </div>
        </div>

        {fullScreenCard && (
          <button
            type="button"
            onClick={() => setFullScreenCard(false)}
            className="mt-6 min-h-[52px] w-full rounded-2xl bg-white text-sm font-black text-slate-900 shadow-lg"
          >
            {t.shareStage.exitFullScreen}
          </button>
        )}
      </div>

      {/* Tap-Only Listening Rating (1-5 Stars, No Notes) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-black text-slate-900 dark:text-white">
          {t.shareStage.rateHeading}
        </h3>
        <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          {t.shareStage.rateExample}
        </p>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {PHILOSOPHY_ORDER.filter((id) => id !== me.groupId).map((id) => {
            const active = listenTarget === id;
            const gTheme = PHILOSOPHY_THEMES[id];
            const rated = room.ratings[`${me.id}:${id}`];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setListenTarget(id)}
                className={`min-h-[44px] rounded-xl px-3 text-xs font-extrabold transition-all ${
                  active
                    ? 'text-white shadow-sm'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
                style={active ? { backgroundColor: gTheme.hex } : undefined}
              >
                G{getGroupNumber(id)} · {t.philosophies[id].shortName}
                {rated ? ` (${rated.stars}★)` : ''}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          {[1, 2, 3, 4, 5].map((val) => {
            const active = (existingRating?.stars ?? 0) >= val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => {
                  triggerHaptic(18);
                  onRatePresentation(listenTarget, val);
                }}
                aria-label={`${val} stars`}
                className={`flex h-12 flex-1 items-center justify-center rounded-2xl border transition-transform active:scale-90 ${
                  active
                    ? 'border-amber-400 bg-amber-100 text-amber-500 dark:border-amber-500 dark:bg-amber-950/60'
                    : 'border-slate-200 bg-slate-50 text-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-600'
                }`}
              >
                <Star className={`h-6 w-6 ${active ? 'fill-amber-400' : ''}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Emoji Reactions (1 per 2s) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span>{t.shareStage.reactHeading}</span>
          <span>{cooldownMs > 0 ? `${(cooldownMs / 1000).toFixed(1)}s` : 'Ready'}</span>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {(
            [
              { type: 'clap' as const, emoji: '👏', label: t.shareStage.clap },
              { type: 'idea' as const, emoji: '💡', label: t.shareStage.idea },
              { type: 'question' as const, emoji: '❓', label: t.shareStage.question },
            ]
          ).map((btn) => (
            <button
              key={btn.type}
              type="button"
              disabled={cooldownMs > 0}
              onClick={() => handleReaction(btn.type)}
              className="flex min-h-[56px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-extrabold text-slate-800 active:scale-95 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <span className="text-xl leading-none">{btn.emoji}</span>
              <span className="mt-1">
                {btn.label} ({room.reactionCounts[btn.type] ?? 0})
              </span>
            </button>
          ))}
        </div>
      </div>

      <OptionalWhyNote
        stageId="share"
        initialText={me.stepNotes?.share?.text ?? ''}
        onSave={onSaveNote}
      />

      <button
        type="button"
        onClick={() => {
          triggerHaptic(20);
          onNextStage();
        }}
        className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-black text-white shadow-md active:scale-[0.98]"
        style={{ backgroundColor: myTheme.hex }}
      >
        <span>{t.shareStage.nextButton}</span>
        <ArrowRight className="h-5 w-5" />
      </button>
    </div>
  );
}
