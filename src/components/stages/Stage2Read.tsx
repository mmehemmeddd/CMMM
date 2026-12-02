import { useState } from 'react';
import { CheckCircle2, RotateCw, Sparkles } from 'lucide-react';
import { PHILOSOPHY_THEMES } from '../../../shared/logic';
import type { RuleTag, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { celebrateMilestone, triggerHaptic } from '../../utils/feedback';
import { InterpretationBadge } from '../InterpretationBadge';
import { WhoDecidesDial } from '../WhoDecidesDial';

interface Stage2ReadProps {
  me: Student;
  onCardsProgress: (count: number) => void;
}

export function Stage2Read({ me, onCardsProgress }: Stage2ReadProps) {
  const t = getTranslations();
  const groupId = me.groupId ?? 'essentialism';
  const phil = t.philosophies[groupId];
  const theme = PHILOSOPHY_THEMES[groupId];

  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [seenIds, setSeenIds] = useState<Record<string, boolean>>({});
  const [dialValue, setDialValue] = useState<RuleTag>(
    groupId === 'essentialism'
      ? 'teacher_sets'
      : groupId === 'existentialism'
      ? 'students_decide'
      : 'we_set_together'
  );
  const [selectedMoveId, setSelectedMoveId] = useState<string | null>(null);

  const flippedCount = Math.max(me.cardsFlippedCount, Object.keys(seenIds).length);
  const progress = Math.min(3, flippedCount) / 3;
  const ringCircumference = 2 * Math.PI * 22;

  const toggleCard = (cardId: string) => {
    triggerHaptic(18);
    setFlippedIds((prev) => ({ ...prev, [cardId]: !prev[cardId] }));

    if (!seenIds[cardId]) {
      const nextSeen = { ...seenIds, [cardId]: true };
      setSeenIds(nextSeen);
      const nextCount = Math.min(3, Object.keys(nextSeen).length);
      onCardsProgress(nextCount);
      if (nextCount === 3) {
        celebrateMilestone([theme.hex]);
      }
    }
  };

  const selectedMove = t.whichMoveOptions.find((m) => m.id === selectedMoveId) ?? null;

  return (
    <div className="space-y-5">
      {/* Header + Progress Ring */}
      <div className="flex items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <span
            className="inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold text-white"
            style={{ backgroundColor: theme.hex }}
          >
            {phil.name}
          </span>
          <h2 className="mt-1 text-lg font-black">{t.readStage.cardsTitle}</h2>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {flippedCount >= 3 ? t.readStage.allFlippedDone : t.readStage.cardsHint}
          </p>
        </div>

        {/* Circular Progress Ring */}
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
          <svg width="56" height="56" className="-rotate-90">
            <circle
              cx="28"
              cy="28"
              r="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              className="text-slate-200 dark:text-slate-700"
            />
            <circle
              cx="28"
              cy="28"
              r="22"
              fill="none"
              stroke={theme.hex}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringCircumference * (1 - progress)}
              className="transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <span className="absolute font-mono text-xs font-black">
            {Math.min(3, flippedCount)}/3
          </span>
        </div>
      </div>

      {/* 3 Tap-to-Flip Cards */}
      <div className="grid grid-cols-1 gap-3">
        {phil.cards.map((card) => {
          const isFlipped = Boolean(flippedIds[card.id]);
          const wasSeen = Boolean(seenIds[card.id]);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => toggleCard(card.id)}
              aria-pressed={isFlipped}
              className="perspective-1000 group block min-h-[168px] w-full text-left focus:outline-none"
            >
              <div
                className={`preserve-3d relative min-h-[168px] w-full transition-transform duration-500 ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front */}
                <div
                  className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-3xl border-2 bg-white p-5 shadow-sm dark:bg-slate-900"
                  style={{ borderColor: wasSeen ? theme.hex : undefined }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-extrabold"
                      style={{ backgroundColor: `${theme.hex}18`, color: theme.hex }}
                    >
                      {card.badge}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {card.isInterpretationExample && <InterpretationBadge />}
                      {wasSeen && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-black text-slate-900 dark:text-white">
                      {card.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
                    <RotateCw className="h-3.5 w-3.5" />
                    {t.readStage.tapToFlip}
                  </div>
                </div>

                {/* Back */}
                <div
                  className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl p-5 text-white shadow-md"
                  style={{
                    background: `linear-gradient(135deg, ${theme.hex}, ${theme.hexDark})`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-white/80">
                      {card.title}
                    </span>
                    {card.isInterpretationExample && <InterpretationBadge />}
                  </div>

                  <p className="text-sm font-semibold leading-relaxed text-white">{card.body}</p>

                  <div className="flex items-center justify-between gap-2 border-t border-white/20 pt-2 text-xs font-bold text-white/90">
                    <span>{card.takeaway}</span>
                    <span className="shrink-0 opacity-75">{t.readStage.tapToReturn}</span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Lab 1: Who decides? Dial */}
      <div className="space-y-2">
        <div className="px-1">
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            {t.readStage.dialTitle}
          </h3>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.readStage.dialSubtitle}
          </p>
        </div>
        <WhoDecidesDial value={dialValue} onChange={setDialValue} />
      </div>

      {/* Interactive Lab 2: Which move fits? Mini-Game */}
      <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              {t.readStage.whichMoveTitle}
            </h3>
            <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.readStage.whichMoveSubtitle}
            </p>
          </div>
          <InterpretationBadge />
        </div>

        <div className="space-y-2">
          {t.whichMoveOptions.map((opt) => {
            const picked = selectedMoveId === opt.id;
            const matchTheme = PHILOSOPHY_THEMES[opt.matchesPhilosophy];
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  setSelectedMoveId(opt.id);
                }}
                className={`min-h-[52px] w-full rounded-2xl border-2 p-3.5 text-left text-sm font-semibold transition-all active:scale-99 ${
                  picked
                    ? 'text-white shadow-md'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                }`}
                style={
                  picked
                    ? { backgroundColor: matchTheme.hex, borderColor: matchTheme.hex }
                    : undefined
                }
              >
                {opt.moveText}
              </button>
            );
          })}
        </div>

        {selectedMove && (
          <div
            className="rounded-2xl border p-4 text-sm"
            style={{
              borderColor: `${PHILOSOPHY_THEMES[selectedMove.matchesPhilosophy].hex}55`,
              backgroundColor: `${PHILOSOPHY_THEMES[selectedMove.matchesPhilosophy].hex}14`,
            }}
          >
            <div
              className="flex items-center gap-1.5 font-black"
              style={{ color: PHILOSOPHY_THEMES[selectedMove.matchesPhilosophy].hex }}
            >
              <Sparkles className="h-4 w-4" />
              {t.readStage.whichMoveCorrectPrefix}:{' '}
              {t.philosophies[selectedMove.matchesPhilosophy].name}
            </div>
            <p className="mt-1 font-medium text-slate-700 dark:text-slate-200">
              {selectedMove.explanation}
            </p>
            <p className="mt-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.readStage.whichMoveTryAnother}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
