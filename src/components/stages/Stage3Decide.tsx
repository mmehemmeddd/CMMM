import { useEffect, useState } from 'react';
import { Check, Lock, MessageSquareWarning } from 'lucide-react';
import {
  PHILOSOPHY_ORDER,
  PHILOSOPHY_THEMES,
  getGroupWriterId,
  isGroupReady,
} from '../../../shared/logic';
import type {
  GroupIdea,
  GroupProposal,
  PhilosophyId,
  RoomState,
  RuleTag,
  Student,
} from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { triggerHaptic } from '../../utils/feedback';
import { GroupCollaborationPanel } from '../GroupCollaborationPanel';
import { InterpretationBadge } from '../InterpretationBadge';
import { QuickFireGame } from '../QuickFireGame';
import { WhoDecidesDial } from '../WhoDecidesDial';

interface Stage3DecideProps {
  room: RoomState;
  me: Student;
  clockOffsetMs: number;
  onUpdateDecide: (patch: {
    whoDecidesStance?: RuleTag | null;
    scenarioMoveId?: string | null;
    scenarioResponse?: string;
    mergedFromAuthor?: string;
    acceptProposalId?: string;
  }) => void;
  onQuickFireAnswer: (choice: PhilosophyId) => void;
  onSaveIdea: (text: string, shared: boolean) => void;
  onSubmitProposal: (kind: GroupProposal['kind'], text: string, tag?: RuleTag) => void;
  onVoteItem: (targetType: 'idea' | 'proposal', targetId: string, vote: 'up' | 'down') => void;
  onConfirmArrived: () => void;
}

export function Stage3Decide({
  room,
  me,
  clockOffsetMs,
  onUpdateDecide,
  onQuickFireAnswer,
  onSaveIdea,
  onSubmitProposal,
  onVoteItem,
  onConfirmArrived,
}: Stage3DecideProps) {
  const t = getTranslations();
  const groupId = me.groupId ?? 'essentialism';
  const group = room.groups[groupId];
  const theme = PHILOSOPHY_THEMES[groupId];
  const phil = t.philosophies[groupId];

  const writerId = getGroupWriterId(room.students, groupId, 'decide');
  const isWriter = writerId === me.id;
  const groupReady = isGroupReady(room.students, groupId);
  const canEditShared = isWriter && groupReady;

  const [draftResponse, setDraftResponse] = useState(group.scenarioResponse);

  useEffect(() => {
    setDraftResponse(group.scenarioResponse);
  }, [group.scenarioResponse]);

  const defaultStance: RuleTag =
    group.whoDecidesStance ??
    (groupId === 'essentialism'
      ? 'teacher_sets'
      : groupId === 'existentialism'
      ? 'students_decide'
      : 'we_set_together');

  const handleMergeIdea = (idea: GroupIdea) => {
    const merged = draftResponse.trim()
      ? `${draftResponse.trim()} ${idea.text}`
      : idea.text;
    setDraftResponse(merged);
    onUpdateDecide({
      scenarioResponse: merged,
      mergedFromAuthor: idea.authorName,
    });
  };

  const handleAcceptProposal = (prop: GroupProposal) => {
    setDraftResponse(prop.text);
    onUpdateDecide({
      scenarioResponse: prop.text,
      mergedFromAuthor: prop.authorName,
      acceptProposalId: prop.id,
    });
  };

  return (
    <div className="space-y-5">
      {/* Live Quick-Fire pops to top whenever active or just revealed */}
      {(room.quickFire.active || room.quickFire.revealed) && (
        <QuickFireGame
          room={room}
          studentId={me.id}
          clockOffsetMs={clockOffsetMs}
          onAnswer={onQuickFireAnswer}
        />
      )}

      {/* Scenario Prompt */}
      <div
        className="rounded-3xl border-2 bg-white p-5 shadow-sm dark:bg-slate-900"
        style={{ borderColor: theme.hex }}
      >
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-white"
          style={{ backgroundColor: theme.hex }}
        >
          <MessageSquareWarning className="h-3.5 w-3.5" />
          {t.decideStage.scenarioBadge} · {phil.shortName}
        </span>

        <p className="mt-3 text-lg font-black leading-snug text-slate-900 dark:text-white">
          {t.decideStage.scenarioText}
        </p>
      </div>

      {/* Section 5b: Private Idea -> Group Idea Board -> Proposals & Votes */}
      <GroupCollaborationPanel
        room={room}
        me={me}
        stageId="decide"
        onSaveIdea={onSaveIdea}
        onSubmitProposal={onSubmitProposal}
        onVoteItem={onVoteItem}
        onMergeIdea={handleMergeIdea}
        onAcceptProposal={handleAcceptProposal}
        onConfirmArrived={onConfirmArrived}
      />

      {/* Shared Group Answer (Editable only by Rotating Writer when Group Ready) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            Shared Group Answer
          </h3>
          {!canEditShared ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Lock className="h-3.5 w-3.5" />
              Writer-only edit
            </span>
          ) : (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {t.decideStage.savedForGroup}
            </span>
          )}
        </div>

        {group.scenarioAuthors.length > 0 && (
          <p className="mt-1 text-xs font-bold text-slate-500">
            {t.groupWork.contributorsLabel}: {group.scenarioAuthors.join(', ')}
          </p>
        )}

        {/* Step 1: Who decides? Dial */}
        <div className="mt-4 space-y-2">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.decideStage.stanceLabel}
          </label>
          <WhoDecidesDial
            value={defaultStance}
            disabled={!canEditShared}
            onChange={(tag) => onUpdateDecide({ whoDecidesStance: tag })}
          />
        </div>

        {/* Step 2: Starter Moves */}
        {canEditShared && (
          <div className="mt-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.decideStage.chooseStarterLabel}
              </label>
              <InterpretationBadge />
            </div>

            <div className="space-y-2">
              {PHILOSOPHY_ORDER.map((id) => {
                const move = t.philosophies[id].scenarioMove;
                const isSelected = group.scenarioMoveId === move.id;
                return (
                  <button
                    key={move.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic(20);
                      setDraftResponse(move.text);
                      onUpdateDecide({
                        scenarioMoveId: move.id,
                        scenarioResponse: move.text,
                      });
                    }}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold transition-all active:scale-[0.98] ${
                      isSelected
                        ? 'text-white shadow-md'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                    }`}
                    style={
                      isSelected
                        ? { backgroundColor: theme.hex, borderColor: theme.hex }
                        : undefined
                    }
                  >
                    <span>{move.text}</span>
                    {isSelected && <Check className="h-5 w-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Team's Final Move Text */}
        <div className="mt-4 space-y-1.5">
          <label
            htmlFor="scenario-custom-move"
            className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            {t.decideStage.customMoveLabel}
          </label>
          <textarea
            id="scenario-custom-move"
            rows={3}
            disabled={!canEditShared}
            value={draftResponse}
            onChange={(e) => setDraftResponse(e.target.value)}
            onBlur={() => {
              if (canEditShared) onUpdateDecide({ scenarioResponse: draftResponse });
            }}
            placeholder={t.decideStage.customMovePlaceholder}
            className="w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:disabled:bg-slate-800/50"
          />
          {canEditShared && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(18);
                onUpdateDecide({ scenarioResponse: draftResponse });
              }}
              className="min-h-[48px] w-full rounded-2xl px-4 text-sm font-extrabold text-white shadow-sm transition-transform active:scale-[0.98]"
              style={{ backgroundColor: theme.hex }}
            >
              Save Team Move
            </button>
          )}
        </div>
      </div>

      {/* Show Quick-Fire standby card below if not currently active */}
      {!room.quickFire.active && !room.quickFire.revealed && (
        <QuickFireGame
          room={room}
          studentId={me.id}
          clockOffsetMs={clockOffsetMs}
          onAnswer={onQuickFireAnswer}
        />
      )}
    </div>
  );
}
