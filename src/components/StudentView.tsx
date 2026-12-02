import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import {
  PHILOSOPHY_THEMES,
  STAGE_ORDER,
  getGroupNumber,
  getStageIndex,
} from '../../shared/logic';
import type {
  EntryVote,
  GroupProposal,
  PhilosophyId,
  ReactionEvent,
  ReactionType,
  RoomState,
  RuleItem,
  RuleTag,
  StageId,
} from '../../shared/types';
import { getTranslations } from '../i18n';
import { CircularTimer } from './CircularTimer';
import { FloatingReactions } from './FloatingReactions';
import { Stage0Lobby } from './stages/Stage0Lobby';
import { Stage0_5Move } from './stages/Stage0_5Move';
import { Stage1Entry } from './stages/Stage1Entry';
import { Stage2Read } from './stages/Stage2Read';
import { Stage3Decide } from './stages/Stage3Decide';
import { Stage4Build } from './stages/Stage4Build';
import { Stage5Share } from './stages/Stage5Share';
import { Stage6Exit } from './stages/Stage6Exit';

interface StudentViewProps {
  room: RoomState;
  studentId: string;
  clockOffsetMs: number;
  reactions: ReactionEvent[];
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<unknown>;
}

export function StudentView({
  room,
  studentId,
  clockOffsetMs,
  reactions,
  onAction,
}: StudentViewProps) {
  const t = getTranslations();
  const me = room.students[studentId];
  const [viewingStage, setViewingStage] = useState<StageId>(room.stage);

  // Follow teacher's active stage automatically whenever teacher advances or switches
  useEffect(() => {
    setViewingStage(room.stage);
  }, [room.stage]);

  const unlockedIdx = getStageIndex(room.unlockedStage);
  const viewingIdx = getStageIndex(viewingStage);
  const effectiveStage: StageId =
    viewingIdx <= unlockedIdx ? viewingStage : room.unlockedStage;

  if (!me) {
    return (
      <div className="mx-auto max-w-md p-6 text-center text-sm font-bold text-slate-500">
        Connecting to your seat in room {room.code}…
      </div>
    );
  }

  const groupId = me.groupId;
  const theme = groupId ? PHILOSOPHY_THEMES[groupId] : null;
  const phil = groupId ? t.philosophies[groupId] : null;
  const groupNum = groupId ? getGroupNumber(groupId) : null;
  const accentHex = theme?.hex ?? '#4F46E5';
  const stageMeta = t.stages[effectiveStage];

  return (
    <div className="mx-auto max-w-xl px-3 pb-28 pt-3 sm:px-5">
      <FloatingReactions events={reactions} />

      {/* Stage Banner + Server-Synced Circular Timer */}
      <div className="mb-4 flex items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {phil && theme && groupNum ? (
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-black text-white"
                style={{ backgroundColor: theme.hex }}
              >
                Group {groupNum} · {phil.shortName}
              </span>
            ) : (
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-black text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                Waiting for draw
              </span>
            )}
            <span className="truncate text-xs font-bold text-slate-500 dark:text-slate-400">
              {me.name}
            </span>
          </div>
          <h1 className="mt-1 text-base font-black tracking-tight text-slate-900 dark:text-white">
            {stageMeta.title}
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {stageMeta.prompt}
          </p>
        </div>

        <CircularTimer
          timer={room.timer}
          clockOffsetMs={clockOffsetMs}
          accentHex={accentHex}
          size="sm"
        />
      </div>

      {/* Stage Content */}
      {effectiveStage === 'lobby' && <Stage0Lobby room={room} me={me} />}

      {effectiveStage === 'move' && (
        <Stage0_5Move
          room={room}
          me={me}
          clockOffsetMs={clockOffsetMs}
          onConfirmArrived={() => onAction('STUDENT_CONFIRM_ARRIVED')}
        />
      )}

      {effectiveStage === 'entry' && (
        <Stage1Entry
          room={room}
          me={me}
          onVote={(vote: EntryVote) => onAction('STUDENT_ENTRY_VOTE', { vote })}
        />
      )}

      {effectiveStage === 'read' && (
        <Stage2Read
          me={me}
          onCardsProgress={(count: number) =>
            onAction('STUDENT_CARDS_PROGRESS', { count })
          }
        />
      )}

      {effectiveStage === 'decide' && (
        <Stage3Decide
          room={room}
          me={me}
          clockOffsetMs={clockOffsetMs}
          onUpdateDecide={(patch: {
            whoDecidesStance?: RuleTag | null;
            scenarioMoveId?: string | null;
            scenarioResponse?: string;
            mergedFromAuthor?: string;
            acceptProposalId?: string;
          }) => onAction('GROUP_UPDATE_DECIDE', patch)}
          onQuickFireAnswer={(choice: PhilosophyId) =>
            onAction('STUDENT_QUICKFIRE_ANSWER', { choice })
          }
          onSaveIdea={(text, shared) =>
            onAction('STUDENT_SAVE_IDEA', { stageId: 'decide', text, shared })
          }
          onSubmitProposal={(kind: GroupProposal['kind'], text: string, tag?: RuleTag) =>
            onAction('STUDENT_SUBMIT_PROPOSAL', { stageId: 'decide', kind, text, tag })
          }
          onVoteItem={(targetType, targetId, vote) =>
            onAction('STUDENT_VOTE_ITEM', { targetType, targetId, vote })
          }
          onConfirmArrived={() => onAction('STUDENT_CONFIRM_ARRIVED')}
        />
      )}

      {effectiveStage === 'build' && (
        <Stage4Build
          room={room}
          me={me}
          onUpdateBuild={(patch: {
            rules?: RuleItem[];
            risk?: string;
            riskAuthorName?: string;
            acceptProposalId?: string;
          }) => onAction('GROUP_UPDATE_BUILD', patch)}
          onSaveIdea={(text, shared) =>
            onAction('STUDENT_SAVE_IDEA', { stageId: 'build', text, shared })
          }
          onSubmitProposal={(kind: GroupProposal['kind'], text: string, tag?: RuleTag) =>
            onAction('STUDENT_SUBMIT_PROPOSAL', { stageId: 'build', kind, text, tag })
          }
          onVoteItem={(targetType, targetId, vote) =>
            onAction('STUDENT_VOTE_ITEM', { targetType, targetId, vote })
          }
          onConfirmArrived={() => onAction('STUDENT_CONFIRM_ARRIVED')}
        />
      )}

      {effectiveStage === 'share' && (
        <Stage5Share
          room={room}
          me={me}
          onRatePresentation={(targetGroupId, stars, note) =>
            onAction('STUDENT_RATE_PRESENTATION', { targetGroupId, stars, note })
          }
          onSendReaction={(reaction: ReactionType) =>
            onAction('STUDENT_REACTION', { reaction })
          }
        />
      )}

      {effectiveStage === 'exit' && (
        <Stage6Exit
          room={room}
          me={me}
          onSubmitExitTicket={(mix, prompts) =>
            onAction('STUDENT_SUBMIT_EXIT_TICKET', { mix, prompts })
          }
        />
      )}

      {/* Attribution Footer */}
      <p className="mt-6 text-center text-[11px] font-medium text-slate-400 dark:text-slate-500">
        {t.app.attribution}
      </p>

      {/* One-handed Bottom Stage Bar (students cannot skip past unlockedStage) */}
      <nav
        aria-label="Session stages"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-1.5 py-2 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95"
      >
        <div className="mx-auto grid max-w-xl grid-cols-8 gap-1">
          {STAGE_ORDER.map((stageId, idx) => {
            const locked = idx > unlockedIdx;
            const isCurrent = stageId === effectiveStage;
            const isTeacherLive = stageId === room.stage;
            return (
              <button
                key={stageId}
                type="button"
                disabled={locked}
                onClick={() => {
                  if (!locked) setViewingStage(stageId);
                }}
                className={`relative flex min-h-[48px] flex-col items-center justify-center rounded-xl px-0.5 text-[10px] font-extrabold transition-all ${
                  isCurrent
                    ? 'text-white shadow-sm'
                    : locked
                    ? 'bg-slate-100 text-slate-400 opacity-60 dark:bg-slate-900 dark:text-slate-600'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                }`}
                style={isCurrent ? { backgroundColor: accentHex } : undefined}
              >
                {locked ? (
                  <Lock className="h-3.5 w-3.5" />
                ) : (
                  <span className="font-mono text-[11px]">{t.stages[stageId].num}</span>
                )}
                <span className="mt-0.5 max-w-full truncate">{t.stages[stageId].short}</span>
                {isTeacherLive && !isCurrent && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-emerald-500" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
