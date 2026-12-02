import { useEffect, useRef, useState } from 'react';
import { Check, Clock, PauseCircle, Sparkles, Users } from 'lucide-react';
import {
  PHILOSOPHY_THEMES,
  STAGE_ORDER,
  getGroupMembers,
  getGroupNumber,
  getGroupProgress,
} from '../../shared/logic';
import type {
  CardCheckStatus,
  PhilosophyId,
  ReactionEvent,
  ReactionType,
  RoomState,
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

  const [activeTab, setActiveTab] = useState<StageId>(() =>
    room.started ? room.stage : 'read'
  );
  const [revealOpen, setRevealOpen] = useState<boolean>(showInitialReveal);
  const [lateBannerVisible, setLateBannerVisible] = useState<boolean>(
    Boolean(me?.joinedLate && room.started)
  );
  const prevStartedRef = useRef<boolean>(room.started);
  const prevRoomStageRef = useRef<StageId>(room.stage);

  // Sync automatically when teacher starts session or server timer auto-advances / skips
  useEffect(() => {
    if (!prevStartedRef.current && room.started) {
      prevStartedRef.current = true;
      setActiveTab(room.stage);
      setRevealOpen(false);
      onClearInitialReveal();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (room.started && prevRoomStageRef.current !== room.stage) {
      prevRoomStageRef.current = room.stage;
      setActiveTab(room.stage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [room.started, room.stage, onClearInitialReveal]);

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
        Connecting…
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

  // PRE-START LOBBY
  if (!room.started) {
    return (
      <div className="mx-auto max-w-xl px-3 pb-16 pt-4 sm:px-5">
        {revealOverlay}

        <div
          className="rounded-3xl border-2 p-5 text-white shadow-lg"
          style={{
            borderColor: theme.hex,
            background: `linear-gradient(135deg, ${theme.hex}, ${theme.hexDark})`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              {t.studentShell.groupLabel} {groupNum}
            </span>
            <span className="rounded-full bg-black/20 px-3 py-1 font-mono text-xs font-black">
              {totalJoined} / {room.expectedStudents} {t.lobby.joinedSuffix}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-black">
            {t.revealOverlay.hi} {me.name}! · {phil.name}
          </h1>
          <p className="mt-1 text-sm font-semibold text-white/90">{phil.tagline}</p>
        </div>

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
          <h2 className="mt-3 text-base font-black text-slate-900 dark:text-white">
            {t.lobby.waitingTitle}
          </h2>

          <div className="mt-4 border-t border-slate-100 pt-3 text-left dark:border-slate-800">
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
                  {m.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-3 pb-6 pt-2 sm:px-5">
      <FloatingReactions events={reactions} />
      {revealOverlay}

      {/* Compact Sticky Top Stepper (sits at top-0 cleanly when scrolled, zero overlap) */}
      <nav
        aria-label="Steps"
        className="sticky top-0 z-30 -mx-3 mb-3 border-b border-slate-200/80 bg-white/95 px-3 py-2 backdrop-blur-md sm:-mx-5 sm:px-5 dark:border-slate-800 dark:bg-slate-950/95"
        style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center justify-between gap-1">
          {STAGE_ORDER.map((stageId, idx) => {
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
                className={`flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-extrabold transition-all active:scale-95 ${
                  isCurrent
                    ? 'text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
                style={isCurrent ? { backgroundColor: theme.hex } : undefined}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                    isCurrent
                      ? 'bg-white/25 text-white'
                      : isDone
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                  }`}
                >
                  {isDone && !isCurrent ? <Check className="h-3 w-3" /> : idx + 1}
                </span>
                <span className="hidden xs:inline sm:inline truncate">{t.stages[stageId].short}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Late Joiner Banner */}
      {lateBannerVisible && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
          <span>{t.studentShell.lateJoinBanner}</span>
          <button
            type="button"
            onClick={() => setLateBannerVisible(false)}
            className="rounded-lg bg-white/80 px-2 py-1 text-[11px] font-black dark:bg-slate-800"
          >
            OK
          </button>
        </div>
      )}

      {/* Paused / Ended Banner */}
      {room.sessionEnded ? (
        <div className="mb-3 flex items-center gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-extrabold text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
          <Clock className="h-4 w-4 shrink-0" />
          <span>{t.studentShell.endedBanner}</span>
        </div>
      ) : room.sessionPaused ? (
        <div className="mb-3 flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          <PauseCircle className="h-4 w-4 shrink-0" />
          <span>{t.studentShell.pausedBanner}</span>
        </div>
      ) : null}

      {/* Compact Group Bar + Step 1 Short Instruction + Synced Timer */}
      <div
        className="mb-4 flex items-center justify-between gap-3 rounded-3xl border-2 bg-white p-3.5 shadow-sm dark:bg-slate-900"
        style={{ borderColor: theme.hex }}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-black text-white"
              style={{ backgroundColor: theme.hex }}
            >
              Group {groupNum} · {phil.shortName}
            </span>
            <span className="text-[11px] font-extrabold text-slate-400">
              {t.studentShell.stepOf} {stageMeta.num} {t.studentShell.of5}
            </span>
          </div>
          <h1 className="mt-1 text-lg font-black tracking-tight text-slate-900 dark:text-white">
            {stageMeta.title}
          </h1>
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {stageMeta.instruction}
          </p>
        </div>

        <CircularTimer
          timer={room.timer}
          clockOffsetMs={clockOffsetMs}
          accentHex={theme.hex}
          size="sm"
        />
      </div>

      {/* Step Content */}
      {activeTab === 'read' && (
        <Stage2Read
          me={me}
          onCardCheck={(cardId: string, status: CardCheckStatus) =>
            onAction('STUDENT_CARD_CHECK', { cardId, status })
          }
          onSaveNote={(stageId, text) =>
            onAction('STUDENT_STEP_NOTE', { stageId, text })
          }
          onNext={() => {
            setActiveTab('decide');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {activeTab === 'decide' && (
        <Stage3Decide
          room={room}
          me={me}
          onVoteMove={(choiceId: string) =>
            onAction('STUDENT_DECIDE_MOVE', { choiceId })
          }
          onVoteDial={(tag: RuleTag) => onAction('STUDENT_DECIDE_DIAL', { tag })}
          onVoteMistake={(choiceId: string) =>
            onAction('STUDENT_DECIDE_MISTAKE', { choiceId })
          }
          onTieBreak={(field, value) => onAction('STUDENT_TIEBREAK', { field, value })}
          onSaveNote={(stageId, text) =>
            onAction('STUDENT_STEP_NOTE', { stageId, text })
          }
          onNextStage={() => {
            setActiveTab('build');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {activeTab === 'build' && (
        <Stage4Build
          room={room}
          me={me}
          clockOffsetMs={clockOffsetMs}
          onSelectRules={(ruleIds: string[]) =>
            onAction('STUDENT_BUILD_RULES', { ruleIds })
          }
          onVoteRuleTag={(ruleId: string, tag: RuleTag) =>
            onAction('STUDENT_BUILD_RULE_TAG', { ruleId, tag })
          }
          onVoteRisk={(riskId: string) => onAction('STUDENT_BUILD_RISK', { riskId })}
          onTieBreak={(field, value, ruleId) =>
            onAction('STUDENT_TIEBREAK', { field, value, ruleId })
          }
          onQuickFireAnswer={(choice: PhilosophyId) =>
            onAction('STUDENT_QUICKFIRE_ANSWER', { choice })
          }
          onSaveNote={(stageId, text) =>
            onAction('STUDENT_STEP_NOTE', { stageId, text })
          }
          onNextStage={() => {
            setActiveTab('share');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {activeTab === 'share' && (
        <Stage5Share
          room={room}
          me={me}
          onRatePresentation={(targetGroupId, stars) =>
            onAction('STUDENT_RATE_PRESENTATION', { targetGroupId, stars })
          }
          onSendReaction={(reaction: ReactionType) =>
            onAction('STUDENT_REACTION', { reaction })
          }
          onSaveNote={(stageId, text) =>
            onAction('STUDENT_STEP_NOTE', { stageId, text })
          }
          onNextStage={() => {
            setActiveTab('exit');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {activeTab === 'exit' && (
        <Stage6Exit
          room={room}
          me={me}
          onSubmitExitTicket={(mix, answers) =>
            onAction('STUDENT_SUBMIT_EXIT_TICKET', { mix, answers })
          }
          onSaveNote={(stageId, text) =>
            onAction('STUDENT_STEP_NOTE', { stageId, text })
          }
        />
      )}
    </div>
  );
}
