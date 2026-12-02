import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lightbulb,
  PauseCircle,
  Sparkles,
  Users,
} from 'lucide-react';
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
import { useServerTimer } from '../hooks/useServerTimer';
import { getTranslations } from '../i18n';
import { celebrateMilestone, triggerHaptic } from '../utils/feedback';
import { CircularTimer } from './CircularTimer';
import { FloatingReactions } from './FloatingReactions';
import { InterpretationBadge } from './InterpretationBadge';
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

  const [activeTab, setActiveTab] = useState<StageId>(() =>
    room.started ? room.stage : 'read'
  );
  const [revealOpen, setRevealOpen] = useState<boolean>(showInitialReveal);
  const [lateBannerVisible, setLateBannerVisible] = useState<boolean>(
    Boolean(me?.joinedLate && room.started)
  );
  const prevStartedRef = useRef<boolean>(room.started);
  const { formatted: timeLeftFormatted } = useServerTimer(room.timer, clockOffsetMs);

  // Jump all waiting lobby phones straight to Step 1 when teacher presses Start Group Work
  useEffect(() => {
    if (!prevStartedRef.current && room.started) {
      prevStartedRef.current = true;
      setActiveTab('read');
      setRevealOpen(false);
      onClearInitialReveal();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (room.started) {
      prevStartedRef.current = true;
    }
  }, [room.started, onClearInitialReveal]);

  useEffect(() => {
    if (me?.joinedLate && room.started) {
      setActiveTab(room.stage);
      setLateBannerVisible(true);
    }
  }, [me?.joinedLate, room.started, room.stage]);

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
  const totalJoined = Object.keys(room.students).length;
  const progress = getGroupProgress(room, groupId);
  const stageMeta = t.stages[activeTab];

  const stepDoneMap: Record<StageId, boolean> = {
    read: progress.readDone,
    decide: progress.decideDone,
    build: progress.buildDone,
    share: progress.shareDone,
    exit: progress.exitDone,
  };

  const currentIdx = STAGE_ORDER.indexOf(activeTab);
  const nextStageId: StageId | null =
    currentIdx >= 0 && currentIdx < STAGE_ORDER.length - 1
      ? STAGE_ORDER[currentIdx + 1]
      : null;

  const revealOverlay = revealOpen && (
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
  );

  // PRE-START LOBBY (Teacher has not pressed "Start Group Work" yet)
  if (!room.started) {
    return (
      <div className="mx-auto max-w-xl px-3 pb-16 pt-4 sm:px-5">
        {revealOverlay}

        {/* Assigned Group Card */}
        <div
          className="rounded-3xl border-2 p-6 text-white shadow-lg"
          style={{
            borderColor: theme.hex,
            background: `linear-gradient(135deg, ${theme.hex}, ${theme.hexDark})`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              {t.studentShell.groupLabel} {groupNum}
            </span>
            <span className="rounded-full bg-black/20 px-3 py-1 font-mono text-xs font-black">
              {totalJoined} / {room.expectedStudents} {t.lobby.joinedSuffix}
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-black tracking-tight">
            {t.revealOverlay.hi} {me.name}!
          </h1>
          <p className="text-lg font-extrabold text-white/95">
            {t.revealOverlay.youAreIn} {groupNum} · {phil.name}
          </p>
          <p className="mt-3 rounded-2xl bg-black/20 p-3.5 text-sm font-medium text-white">
            {phil.tagline}
          </p>
        </div>

        {/* Friendly Waiting Animation + Counter */}
        <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex items-center justify-center gap-2">
            <span className="h-3 w-3 animate-bounce rounded-full bg-indigo-500" />
            <span
              className="h-3 w-3 animate-bounce rounded-full bg-emerald-500"
              style={{ animationDelay: '150ms' }}
            />
            <span
              className="h-3 w-3 animate-bounce rounded-full bg-amber-500"
              style={{ animationDelay: '300ms' }}
            />
          </div>
          <h2 className="mt-3 text-lg font-black text-slate-900 dark:text-white">
            {t.lobby.waitingTitle}
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.lobby.waitingSubtitle}
          </p>
          <p className="mt-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
            {t.lobby.incompleteOkNote}
          </p>

          {/* Teammates already in this group */}
          <div className="mt-4 border-t border-slate-100 pt-4 text-left dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {t.lobby.teammatesHeading}
              </span>
              <span>{members.length}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {members.map((m) => (
                <span
                  key={m.id}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                    m.id === me.id
                      ? 'text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                  style={m.id === me.id ? { backgroundColor: theme.hex } : undefined}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      m.connected ? 'bg-emerald-400' : 'bg-slate-400'
                    }`}
                  />
                  {m.name}
                  {m.id === me.id ? ' (you)' : ''}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-3 pb-16 pt-3 sm:px-5">
      <FloatingReactions events={reactions} />
      {revealOverlay}

      {/* Late Joiner Banner */}
      {lateBannerVisible && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-extrabold text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
          <span>{t.studentShell.lateJoinBanner}</span>
          <button
            type="button"
            onClick={() => setLateBannerVisible(false)}
            className="rounded-lg bg-white/70 px-2 py-1 text-[11px] font-black text-indigo-800 dark:bg-slate-800 dark:text-indigo-200"
          >
            OK
          </button>
        </div>
      )}

      {/* Clear Top Stepper: 1 Read -> 2 Decide -> 3 Build -> 4 Share -> 5 Exit */}
      <nav
        aria-label="Step-by-step guide"
        className="mb-3 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-5 gap-1">
          {STAGE_ORDER.map((stageId) => {
            const isCurrent = stageId === activeTab;
            const isDone = stepDoneMap[stageId];
            return (
              <button
                key={stageId}
                type="button"
                onClick={() => {
                  setActiveTab(stageId);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl px-1 text-[11px] font-extrabold transition-all active:scale-95 ${
                  isCurrent
                    ? 'text-white shadow-sm'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/70 dark:text-slate-200'
                }`}
                style={isCurrent ? { backgroundColor: theme.hex } : undefined}
              >
                <div className="flex items-center gap-0.5">
                  <span className="font-mono">{t.stages[stageId].num}</span>
                  {isDone && (
                    <CheckCircle2
                      className={`h-3 w-3 ${isCurrent ? 'text-white' : 'text-emerald-500'}`}
                    />
                  )}
                </div>
                <span className="max-w-full truncate">{t.stages[stageId].short}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Persistent Group Header + Synced 10-Min Timer */}
      <div
        className="mb-3 rounded-3xl border-2 bg-white p-4 shadow-sm dark:bg-slate-900"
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
        <div className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-extrabold">
            <span className="text-slate-500 dark:text-slate-400">
              {t.studentShell.progressLabel}: {progress.completedSteps}/{progress.totalSteps}
            </span>
            <span style={{ color: theme.hex }}>{progress.percent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progress.percent}%`, backgroundColor: theme.hex }}
            />
          </div>
        </div>
      </div>

      {/* Session Paused / Ended Banner */}
      {room.sessionEnded ? (
        <div className="mb-3 flex items-center gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-extrabold text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
          <Clock className="h-4 w-4 shrink-0" />
          <span>{t.studentShell.sessionEndedBanner}</span>
        </div>
      ) : room.sessionPaused ? (
        <div className="mb-3 flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-extrabold text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          <PauseCircle className="h-4 w-4 shrink-0" />
          <span>{t.studentShell.sessionPausedBanner}</span>
        </div>
      ) : null}

      {/* Step Guide Card: What to do (1 sentence), Time left, "How it works" example */}
      <div className="mb-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
            {stageMeta.title}
          </h1>
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Pace: {stageMeta.suggestedTime}
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-black text-white"
              style={{ backgroundColor: theme.hex }}
            >
              {t.studentShell.timeLeftLabel}: {timeLeftFormatted}
            </span>
          </div>
        </div>

        <p className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          {stageMeta.whatToDo}
        </p>

        <div className="mt-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3 dark:border-amber-900/50 dark:bg-amber-950/25">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-amber-900 dark:text-amber-200">
              <Lightbulb className="h-3.5 w-3.5" />
              {t.studentShell.howItWorksLabel}
            </span>
            <InterpretationBadge />
          </div>
          <p className="mt-1 text-xs font-semibold leading-relaxed text-amber-950 dark:text-amber-100">
            {stageMeta.howItWorksExample}
          </p>
        </div>
      </div>

      {/* Step Screen Content */}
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

      {/* Big "Done" Button to Advance Step-by-Step */}
      {nextStageId && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic(22);
            setActiveTab(nextStageId);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="mt-5 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-black text-white shadow-lg transition-transform active:scale-[0.98]"
          style={{ backgroundColor: theme.hex }}
        >
          <span>{stageMeta.doneButton}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      )}

      <p className="mt-6 text-center text-[11px] font-medium text-slate-400 dark:text-slate-500">
        {t.app.attribution}
      </p>
    </div>
  );
}
