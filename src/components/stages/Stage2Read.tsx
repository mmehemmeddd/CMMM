import { useState } from 'react';
import { ArrowRight, Check, HelpCircle, RotateCw } from 'lucide-react';
import { PHILOSOPHY_THEMES } from '../../../shared/logic';
import type { CardCheckStatus, StageId, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { celebrateMilestone, triggerHaptic } from '../../utils/feedback';
import { InterpretationBadge } from '../InterpretationBadge';
import { OptionalWhyNote } from '../OptionalWhyNote';

interface Stage2ReadProps {
  me: Student;
  onCardCheck: (cardId: string, status: CardCheckStatus) => void;
  onSaveNote: (stageId: StageId, text: string) => void;
  onNext: () => void;
}

export function Stage2Read({ me, onCardCheck, onSaveNote, onNext }: Stage2ReadProps) {
  const t = getTranslations();
  const phil = t.philosophies[me.groupId];
  const theme = PHILOSOPHY_THEMES[me.groupId];

  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const checkedCount = Object.keys(me.cardChecks).length;
  const progress = Math.min(3, checkedCount) / 3;
  const ringCircumference = 2 * Math.PI * 20;

  const toggleCard = (cardId: string) => {
    triggerHaptic(16);
    setFlippedIds((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
  };

  const handleCheck = (cardId: string, status: CardCheckStatus) => {
    triggerHaptic(20);
    const wasNew = !me.cardChecks[cardId];
    onCardCheck(cardId, status);
    if (wasNew && checkedCount + 1 >= 3) {
      celebrateMilestone([theme.hex]);
    }
  };

  return (
    <div className="space-y-3">
      {/* Compact Header + Progress Ring */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <p className="text-sm font-black text-slate-900 dark:text-white">
            {phil.name}
          </p>
          <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.readStage.exampleLine}
          </p>
        </div>

        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
          <svg width="48" height="48" className="-rotate-90">
            <circle
              cx="24"
              cy="24"
              r="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              className="text-slate-200 dark:text-slate-700"
            />
            <circle
              cx="24"
              cy="24"
              r="20"
              fill="none"
              stroke={theme.hex}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringCircumference * (1 - progress)}
              className="transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <span className="absolute font-mono text-xs font-black">
            {Math.min(3, checkedCount)}/3
          </span>
        </div>
      </div>

      {/* 3 Tap-to-Flip Cards + Got it / Not sure */}
      <div className="space-y-2.5">
        {phil.cards.map((card, idx) => {
          const isFlipped = Boolean(flippedIds[card.id]);
          const check = me.cardChecks[card.id];
          return (
            <div
              key={card.id}
              className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => toggleCard(card.id)}
                aria-pressed={isFlipped}
                className="perspective-1000 block w-full text-left focus:outline-none"
              >
                <div
                  className={`preserve-3d grid w-full transition-transform duration-500 ${
                    isFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div
                    className="backface-hidden col-start-1 row-start-1 flex items-center justify-between gap-3 rounded-xl border-2 bg-slate-50/80 p-3.5 dark:bg-slate-800/70"
                    style={{ borderColor: check ? theme.hex : undefined }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl leading-none">{card.emoji}</span>
                      <div>
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                          Card {idx + 1}/3
                        </div>
                        <div className="text-base font-black text-slate-900 dark:text-white">
                          {card.title}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {card.isInterpretationExample && <InterpretationBadge />}
                      <RotateCw className="h-4 w-4 text-slate-400" />
                    </div>
                  </div>

                  {/* Back */}
                  <div
                    className="backface-hidden rotate-y-180 col-start-1 row-start-1 flex flex-col justify-center rounded-xl p-3.5 text-white"
                    style={{
                      background: `linear-gradient(135deg, ${theme.hex}, ${theme.hexDark})`,
                    }}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase text-white/80">
                        {card.emoji} {card.title}
                      </span>
                      {card.isInterpretationExample && <InterpretationBadge />}
                    </div>
                    <p className="text-sm font-bold leading-snug">{card.line1}</p>
                    <p className="mt-1 text-sm font-semibold text-white/90">{card.line2}</p>
                  </div>
                </div>
              </button>

              {/* Quick Check: Got it / Not sure */}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleCheck(card.id, 'got_it')}
                  className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl text-sm font-black transition-all active:scale-95 ${
                    check === 'got_it'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  {t.readStage.gotIt} 👍
                </button>
                <button
                  type="button"
                  onClick={() => handleCheck(card.id, 'unsure')}
                  className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl text-sm font-black transition-all active:scale-95 ${
                    check === 'unsure'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <HelpCircle className="h-4 w-4" />
                  {t.readStage.notSure} 🤔
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <OptionalWhyNote
        stageId="read"
        initialText={me.stepNotes?.read?.text ?? ''}
        onSave={onSaveNote}
      />

      <button
        type="button"
        onClick={() => {
          triggerHaptic(20);
          onNext();
        }}
        className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-black text-white shadow-md active:scale-[0.98]"
        style={{ backgroundColor: theme.hex }}
      >
        <span>{t.readStage.nextButton}</span>
        <ArrowRight className="h-5 w-5" />
      </button>
    </div>
  );
}
