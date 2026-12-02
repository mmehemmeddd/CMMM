import { useEffect, useState } from 'react';
import { Expand, Minimize2, Send, Star } from 'lucide-react';
import {
  PHILOSOPHY_ORDER,
  PHILOSOPHY_THEMES,
  REACTION_COOLDOWN_MS,
  getGroupNumber,
  getManagementModelForTag,
} from '../../../shared/logic';
import type { PhilosophyId, ReactionType, RoomState, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { triggerHaptic } from '../../utils/feedback';

interface Stage5ShareProps {
  room: RoomState;
  me: Student;
  onRatePresentation: (targetGroupId: PhilosophyId, stars: number, note: string) => void;
  onSendReaction: (reaction: ReactionType) => void;
}

export function Stage5Share({
  room,
  me,
  onRatePresentation,
  onSendReaction,
}: Stage5ShareProps) {
  const t = getTranslations();

  // My group's Present Card + ability to view/rate any other group on the Listening Sheet
  const myGroup = room.groups[me.groupId];
  const myPhil = t.philosophies[me.groupId];
  const myTheme = PHILOSOPHY_THEMES[me.groupId];

  const defaultListenTarget: PhilosophyId =
    room.activePresenterGroupId && room.activePresenterGroupId !== me.groupId
      ? room.activePresenterGroupId
      : PHILOSOPHY_ORDER.find((id) => id !== me.groupId) ?? 'essentialism';

  const [listenTarget, setListenTarget] = useState<PhilosophyId>(defaultListenTarget);
  const [fullScreenCard, setFullScreenCard] = useState(false);

  useEffect(() => {
    if (room.activePresenterGroupId && room.activePresenterGroupId !== me.groupId) {
      setListenTarget(room.activePresenterGroupId);
    }
  }, [room.activePresenterGroupId, me.groupId]);

  const existingRating = room.ratings[`${me.id}:${listenTarget}`];
  const [stars, setStars] = useState<number>(existingRating?.stars ?? 5);
  const [note, setNote] = useState<string>(existingRating?.note ?? '');
  const [savedBanner, setSavedBanner] = useState(false);

  const [cooldownMs, setCooldownMs] = useState(0);

  useEffect(() => {
    setStars(existingRating?.stars ?? 5);
    setNote(existingRating?.note ?? '');
    setSavedBanner(false);
  }, [listenTarget, existingRating?.stars, existingRating?.note]);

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

  const stanceTag =
    myGroup.whoDecidesStance ??
    (me.groupId === 'essentialism'
      ? 'teacher_sets'
      : me.groupId === 'existentialism'
      ? 'students_decide'
      : 'we_set_together');
  const modelInfo = t.models[getManagementModelForTag(stanceTag)];

  return (
    <div className="space-y-4">
      {/* My Group's Full-Screen Present Card */}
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
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
              Group {getGroupNumber(me.groupId)} Present Card
            </span>
            <button
              type="button"
              onClick={() => setFullScreenCard((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/20 px-3 text-xs font-extrabold text-white hover:bg-white/30 active:scale-95"
            >
              {fullScreenCard ? (
                <>
                  <Minimize2 className="h-4 w-4" />
                  {t.shareStage.exitPresent}
                </>
              ) : (
                <>
                  <Expand className="h-4 w-4" />
                  {t.shareStage.fullScreenPresent}
                </>
              )}
            </button>
          </div>

          <h2 className={`mt-3 font-black tracking-tight ${fullScreenCard ? 'text-4xl' : 'text-2xl'}`}>
            Group {getGroupNumber(me.groupId)} · {myPhil.name}
          </h2>
          <p className="text-sm font-bold text-white/85">
            {modelInfo.name} Model ({modelInfo.citation})
          </p>

          <div className="mt-4 rounded-2xl bg-black/20 p-3.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/75">
              {t.shareStage.moveLabel}
            </div>
            <p className={`mt-1 font-bold ${fullScreenCard ? 'text-lg' : 'text-sm'}`}>
              {myGroup.scenarioResponse.trim() || t.shareStage.noMoveYet}
            </p>
          </div>

          <div className="mt-3 rounded-2xl bg-black/20 p-3.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/75">
              {t.shareStage.rulesLabel}
            </div>
            {myGroup.rules.length === 0 ? (
              <p className="mt-1 text-sm text-white/75">{t.shareStage.noRulesYet}</p>
            ) : (
              <ol className="mt-2 space-y-2">
                {myGroup.rules.map((r, i) => (
                  <li key={r.id} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/25 text-xs font-black">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className={`font-bold ${fullScreenCard ? 'text-base' : 'text-sm'}`}>
                        {r.text}
                      </div>
                      <span className="inline-block rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                        {t.ruleTags[r.tag]}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="mt-3 rounded-2xl bg-black/20 p-3.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/75">
              {t.shareStage.riskLabel}
            </div>
            <p className={`mt-1 font-bold ${fullScreenCard ? 'text-lg' : 'text-sm'}`}>
              {myGroup.risk.trim() || t.shareStage.noRiskYet}
            </p>
          </div>
        </div>

        {fullScreenCard && (
          <button
            type="button"
            onClick={() => setFullScreenCard(false)}
            className="mt-6 min-h-[52px] w-full rounded-2xl bg-white text-sm font-black text-slate-900 shadow-lg"
          >
            {t.shareStage.exitPresent}
          </button>
        )}
      </div>

      {/* Listening Sheet (choose any other group to rate 1-5 + write 1 note) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-black text-slate-900 dark:text-white">
          {t.shareStage.listeningSheetTitle}
        </h3>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {PHILOSOPHY_ORDER.filter((id) => id !== me.groupId).map((id) => {
            const active = listenTarget === id;
            const gTheme = PHILOSOPHY_THEMES[id];
            const rated = Boolean(room.ratings[`${me.id}:${id}`]);
            return (
              <button
                key={id}
                type="button"
                onClick={() => setListenTarget(id)}
                className={`min-h-[42px] rounded-xl px-3 text-xs font-extrabold transition-all ${
                  active
                    ? 'text-white shadow-sm'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
                style={active ? { backgroundColor: gTheme.hex } : undefined}
              >
                G{getGroupNumber(id)} · {t.philosophies[id].shortName}
                {rated ? ' ✓' : ''}
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          <span className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.shareStage.rateLabel} ({t.philosophies[listenTarget].shortName})
          </span>
          <div className="mt-2 flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((val) => {
              const active = val <= stars;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    triggerHaptic(15);
                    setStars(val);
                  }}
                  aria-label={`${val} stars`}
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition-transform active:scale-90 ${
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

        <div className="mt-3">
          <label
            htmlFor="listening-note"
            className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            {t.shareStage.noteLabel}
          </label>
          <textarea
            id="listening-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.shareStage.notePlaceholder}
            className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(20);
            onRatePresentation(listenTarget, stars, note);
            setSavedBanner(true);
          }}
          className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-indigo-500 active:scale-[0.98]"
        >
          <Send className="h-4 w-4" />
          {t.shareStage.saveListening}
        </button>

        {savedBanner && (
          <p className="mt-2 text-center text-xs font-bold text-emerald-600 dark:text-emerald-400">
            {t.shareStage.savedListening}
          </p>
        )}
      </div>

      {/* Live Reactions Bar (1 per 2s throttle) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span>{t.shareStage.reactionsTitle}</span>
          <span>
            {cooldownMs > 0
              ? `${t.shareStage.reactionCooldown} (${(cooldownMs / 1000).toFixed(1)}s)`
              : 'Ready'}
          </span>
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
              className="flex min-h-[56px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-extrabold text-slate-800 transition-all hover:bg-slate-100 active:scale-95 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <span className="text-xl leading-none">{btn.emoji}</span>
              <span className="mt-1">
                {btn.label} ({room.reactionCounts[btn.type] ?? 0})
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
