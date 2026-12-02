import { useEffect, useState } from 'react';
import { CheckCircle2, PauseCircle, Sparkles } from 'lucide-react';
import {
  PHILOSOPHY_THEMES,
  STAGE_ORDER,
  getGroupMembers,
  getGroupNumber,
  getGroupProgress,
} from '../../shared/logic';
import type {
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
import { celebrateMilestone } from '../utils/feedback';
import { CircularTimer } from './CircularTimer';
import { FloatingReactions } from './FloatingReactions';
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
  showInitialReveal: boolean;
  onClearInitialReveal: () => void;
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<unknown>;
}

export function StudentView({
  room,
  studentId,
  clockOffsetMs,
  reactions,
  showInitialReveal,
  onClearInitialReveal,
  onAction,
}: StudentViewProps) {
  const t = getTranslations();
  const me = room.students[studentId];
  const [activeTab, setActiveTab] = useState<StageId>('read');
  const [revealOpen, setRevealOpen] = useState<boolean>(showInitialReveal);

  // Auto-dismiss the 2-second full-screen group reveal after joining
  useEffect(() => {
    if (!revealOpen || !me) return;
    celebrateMilestone([PHILOSOPHY_THEMES[me.groupId].hex, '#ffffff']);
    const id = window.setTimeout(() => {
      setRevealOpen(false);
      onClearInitialReveal();
    }, 2000);
    return () => window.clearTimeout(id);
  }, [revealOpen, me, onClearInitialReveal]);

  if (!me) {
    return (
      <div className="mx-auto max-w-md p-6 text-center text-sm font-bold text-slate-500">
        Connecting to your seat in room {room.code}…
      </div>
    );
  }

  const groupId = me.groupId;
  const theme = PHILOSOPHY_THEMES[groupId];
  const phil = t.philosophies[groupId];
  const groupNum = getGroupNumber(groupId);
  const members = getGroupMembers(room.students, groupId);
  const progress = getGroupProgress(room, groupId);
  const stageMeta = t.stages[activeTab];

  const stepDoneMap: Record<StageId, boolean> = {
    read: progress.readDone,
    decide: progress.decideDone,
    build: progress.buildDone,
    share: progress.shareDone,
    exit: progress.exitDone,
  };

  return (
    <div className="mx-auto max-w-xl px-3 pb-28 pt-3 sm:px-5">
      <FloatingReactions events={reactions} />

      {/* 2-Second Full-Screen Group Reveal Overlay */}
      {revealOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center text-white"
          style={{
            background: `linear-gradient(155deg, ${theme.hex}, ${theme.hexDark})`,
          }}
        >
          <div className="animate-pop-reveal max-w-md space-y-4">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-white/20 text-5xl font-black shadow-xl ring-4 ring-white/40">
              {groupNum}
            </div>
            <p className="text-xl font-black text-white/95">
              {t.revealOverlay.hi} {me.name}!
            </p>
            <h2 className="text-3xl font-black tracking-tight">
              {t.revealOverlay.youAreIn} {groupNum} · {phil.name}
            </h2>
            <p className="text-sm font-bold text-white/85">
              {t.revealOverlay.enteringWorkspace}
            </p>
            <button
              type="button"
              onClick={() => {
                setRevealOpen(false);
                onClearInitialReveal();
              }}
              className="mt-2 min-h-[48px] rounded-2xl bg-white px-6 text-sm font-black text-slate-900 shadow-lg"
            >
              {t.revealOverlay.continueNow}
            </button>
          </div>
        </div>
      )}

      {/* Persistent Group Top Bar (Color, Number, Name, Member Names, Progress, Timer) */}
      <div
        className="mb-4 rounded-3xl border-2 bg-white p-4 shadow-sm dark:bg-slate-900"
        style={{ borderColor: theme.hex }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black text-white"
                style={{ backgroundColor: theme.hex }}
              >
                <Sparkles className="h-3 w-3" />
                {t.studentShell.groupLabel} {groupNum} · {phil.name}
              </span>
              <button
                type="button"
                onClick={() => setRevealOpen(true)}
                className="text-[11px] font-bold text-slate-400 underline"
              >
                {t.studentShell.reopenReveal}
              </button>
            </div>

            {/* Member Names */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                {t.studentShell.membersLabel}:
              </span>
              {members.map((m) => (
                <span
                  key={m.id}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    m.id === me.id
                      ? 'text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                  style={m.id === me.id ? { backgroundColor: theme.hex } : undefined}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      m.connected ? 'bg-emerald-400' : 'bg-slate-400'
                    }`}
                  />
                  {m.name}
                </span>
              ))}
            </div>
          </div>

          <CircularTimer
            timer={room.timer}
            clockOffsetMs={clockOffsetMs}
            accentHex={theme.hex}
            size="sm"
          />
        </div>

        {/* Group Progress Bar */}
        <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-extrabold">
            <span className="text-slate-500 dark:text-slate-400">
              {t.studentShell.progressLabel}: {progress.completedSteps}/{progress.totalSteps}
            </span>
            <span style={{ color: theme.hex }}>{progress.percent}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progress.percent}%`, backgroundColor: theme.hex }}
            />
          </div>
        </div>

        <div className="mt-2.5">
          <h1 className="text-base font-black tracking-tight text-slate-900 dark:text-white">
            {stageMeta.title}
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {stageMeta.prompt}
          </p>
        </div>
      </div>

      {/* Non-blocking Session Paused Banner */}
      {room.sessionPaused && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-extrabold text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          <PauseCircle className="h-4 w-4 shrink-0" />
          <span>{t.studentShell.sessionPausedBanner}</span>
        </div>
      )}

      {/* Open-Access Task Steps (No Teacher Locking!) */}
      {activeTab === 'read' && (
        <Stage2Read
          me={me}
          onCardsProgress={(count: number) =>
            onAction('STUDENT_CARDS_PROGRESS', { count })
          }
        />
      )}

      {activeTab === 'decide' && (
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
          onTakeOverWriter={() =>
            onAction('STUDENT_TAKEOVER_WRITER', { stageId: 'decide' })
          }
        />
      )}

      {activeTab === 'build' && (
        <Stage4Build
          room={room}
          me={me}
          clockOffsetMs={clockOffsetMs}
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
          onTakeOverWriter={() =>
            onAction('STUDENT_TAKEOVER_WRITER', { stageId: 'build' })
          }
        />
      )}

      {activeTab === 'share' && (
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

      {activeTab === 'exit' && (
        <Stage6Exit
          room={room}
          me={me}
          onSubmitExitTicket={(mix, prompts) =>
            onAction('STUDENT_SUBMIT_EXIT_TICKET', { mix, prompts })
          }
        />
      )}

      <p className="mt-6 text-center text-[11px] font-medium text-slate-400 dark:text-slate-500">
        {t.app.attribution}
      </p>

      {/* One-handed Bottom 5-Step Bar (Free Navigation — Never Locked) */}
      <nav
        aria-label="Group tasks"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 py-2 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95"
      >
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-1.5">
          {STAGE_ORDER.map((stageId) => {
            const isCurrent = stageId === activeTab;
            const isDone = stepDoneMap[stageId];
            return (
              <button
                key={stageId}
                type="button"
                onClick={() => setActiveTab(stageId)}
                className={`relative flex min-h-[50px] flex-col items-center justify-center rounded-xl px-1 text-[11px] font-extrabold transition-all active:scale-95 ${
                  isCurrent
                    ? 'text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                }`}
                style={isCurrent ? { backgroundColor: theme.hex } : undefined}
              >
                <div className="flex items-center gap-1">
                  <span className="font-mono text-xs">{t.stages[stageId].num}</span>
                  {isDone && (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        isCurrent ? 'text-white' : 'text-emerald-500'
                      }`}
                    />
                  )}
                </div>
                <span className="mt-0.5 truncate max-w-full">{t.stages[stageId].short}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
