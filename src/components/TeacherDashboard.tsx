import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  BarChart3,
  Check,
  Copy,
  Download,
  Flame,
  Monitor,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Square,
  Star,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  PHILOSOPHY_ORDER,
  PHILOSOPHY_THEMES,
  STAGE_ORDER,
  getGroupMembers,
  getGroupNumber,
  getGroupProgress,
  getManagementModelForTag,
} from '../../shared/logic';
import type { PhilosophyId, ReactionEvent, RoomState, StageId } from '../../shared/types';
import { getTranslations } from '../i18n';
import { CircularTimer } from './CircularTimer';
import { FloatingReactions } from './FloatingReactions';
import { QuickFireGame } from './QuickFireGame';
import { TeacherResultsView } from './TeacherResultsView';

interface TeacherDashboardProps {
  room: RoomState;
  clockOffsetMs: number;
  reactions: ReactionEvent[];
  onAction: (type: string, payload?: Record<string, unknown>) => Promise<unknown>;
  onCreateNewRoom: () => void;
}

type TeacherViewMode = 'control' | 'projector' | 'results';

export function TeacherDashboard({
  room,
  clockOffsetMs,
  reactions,
  onAction,
  onCreateNewRoom,
}: TeacherDashboardProps) {
  const t = getTranslations();
  const [viewMode, setViewMode] = useState<TeacherViewMode>('control');
  const [qrSvg, setQrSvg] = useState('');
  const [copied, setCopied] = useState(false);
  const [lateStudentName, setLateStudentName] = useState('');

  const projectorMode = viewMode === 'projector';

  const joinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/join/${room.code}`
      : `/join/${room.code}`;

  useEffect(() => {
    QRCode.toString(joinUrl, {
      type: 'svg',
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((svg) => setQrSvg(svg))
      .catch(() => setQrSvg(''));
  }, [joinUrl]);

  const students = Object.values(room.students).sort((a, b) => a.joinedAt - b.joinedAt);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(room, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `philosophy-lab-${room.code}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    const headers = [
      'StudentName',
      'GroupNumber',
      'Philosophy',
      'CardsFlipped',
      'QuickFireScore',
      'DecideIdea',
      'BuildIdea',
      'ExitMix_Essentialism',
      'ExitMix_Progressivism',
      'ExitMix_Reconstructionism',
      'ExitMix_Existentialism',
      'ExitMix_Constructivism',
      'ExitPrompt1',
      'ExitPrompt2',
      'ExitPrompt3',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = students.map((s) => {
      const ticket = room.exitTickets[s.id];
      const dIdea = room.ideas[`decide:${s.id}`]?.text ?? '';
      const bIdea = room.ideas[`build:${s.id}`]?.text ?? '';
      return [
        s.name,
        getGroupNumber(s.groupId),
        t.philosophies[s.groupId].shortName,
        s.cardsFlippedCount,
        s.score,
        dIdea,
        bIdea,
        ticket?.mix.essentialism ?? '',
        ticket?.mix.progressivism ?? '',
        ticket?.mix.reconstructionism ?? '',
        ticket?.mix.existentialism ?? '',
        ticket?.mix.constructivism ?? '',
        ticket?.prompts[0] ?? '',
        ticket?.prompts[1] ?? '',
        ticket?.prompts[2] ?? '',
      ]
        .map(esc)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `philosophy-lab-${room.code}-results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const presenterId = room.activePresenterGroupId ?? 'essentialism';
  const presenterTheme = PHILOSOPHY_THEMES[presenterId];
  const presenterGroup = room.groups[presenterId];
  const ratingsList = Object.values(room.ratings);

  const exitTickets = Object.values(room.exitTickets);
  const exitAverages = PHILOSOPHY_ORDER.map((id) => {
    const sum = exitTickets.reduce((acc, item) => acc + (item.mix[id] ?? 0), 0);
    return {
      id,
      avg: exitTickets.length > 0 ? Math.round(sum / exitTickets.length) : 0,
    };
  });

  return (
    <div className="mx-auto max-w-6xl px-3 pb-16 pt-4 sm:px-6">
      <FloatingReactions events={reactions} />

      {/* Top Host Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {t.teacher.dashboardTitle}
            </span>
            {room.sessionEnded ? (
              <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-black text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                {t.teacher.sessionEndedBadge}
              </span>
            ) : room.started ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                {t.teacher.sessionLiveBadge}
              </span>
            ) : (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                Lobby · Waiting to Start
              </span>
            )}
          </div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">
            {room.started ? t.stages[room.stage].title : `${students.length} / ${room.expectedStudents} ${t.teacher.joinedLabel}`}
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {room.started
              ? t.stages[room.stage].prompt
              : 'Press Start Group Work whenever you are ready—incomplete groups still start together.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('control')}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-4 text-xs font-extrabold transition-all ${
              viewMode === 'control'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t.teacher.exitProjector}
          </button>

          <button
            type="button"
            onClick={() => setViewMode('projector')}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-4 text-xs font-extrabold transition-all ${
              viewMode === 'projector'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
            }`}
          >
            <Monitor className="h-4 w-4" />
            {t.teacher.projectorMode}
          </button>

          <button
            type="button"
            onClick={() => setViewMode('results')}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-4 text-xs font-extrabold transition-all ${
              viewMode === 'results'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            {t.teacher.resultsMode}
          </button>

          {viewMode === 'control' && (
            <>
              <button
                type="button"
                onClick={exportJson}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download className="h-4 w-4" />
                {t.teacher.exportSummary}
              </button>
              <button
                type="button"
                onClick={onCreateNewRoom}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3 text-xs font-extrabold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
              >
                {t.teacher.resetAll}
              </button>
            </>
          )}
        </div>
      </div>

      {viewMode === 'results' ? (
        <TeacherResultsView
          room={room}
          onExportJson={exportJson}
          onExportCsv={exportCsv}
        />
      ) : (
        <>
          {/* Room Code + QR + Server Timer Row */}
          <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.teacher.roomCodeLabel}
                </span>
                <div className="font-mono text-5xl font-black tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                  {room.code}
                </div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.teacher.scanToJoin}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-100 px-3 text-xs font-extrabold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copied ? t.teacher.copiedLink : t.teacher.copyJoinLink}
                  </button>
                  <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-50 px-3 text-xs font-extrabold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                    <Users className="h-4 w-4" />
                    {students.length} / {room.expectedStudents} {t.teacher.joinedLabel}
                  </span>
                </div>
              </div>

              {qrSvg && (
                <div
                  className={`shrink-0 self-center overflow-hidden rounded-2xl border-4 border-white bg-white p-2 shadow-md ${
                    projectorMode ? 'h-48 w-48' : 'h-36 w-36'
                  }`}
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                  aria-label={`QR code to join room ${room.code}`}
                />
              )}
            </div>

            {/* Circular Timer + Start Group Work / Session Pause Controls */}
            <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
              <CircularTimer
                timer={room.timer}
                clockOffsetMs={clockOffsetMs}
                size={projectorMode ? 'lg' : 'md'}
              />

              <div className="grid w-full flex-1 grid-cols-2 gap-2">
                {!room.started ? (
                  <button
                    type="button"
                    onClick={() => onAction('TEACHER_START_SESSION')}
                    className="col-span-2 inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-base font-black text-white shadow-lg hover:opacity-95 active:scale-[0.98]"
                  >
                    <Play className="h-5 w-5" />
                    {t.teacher.startGroupWork}
                  </button>
                ) : room.timer.status === 'running' ? (
                  <button
                    type="button"
                    onClick={() => onAction('TEACHER_TIMER_CONTROL', { command: 'pause' })}
                    className="col-span-2 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-amber-500 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-amber-400"
                  >
                    <Pause className="h-4 w-4" />
                    {t.timer.pause}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onAction('TEACHER_TIMER_CONTROL', {
                        command: room.timer.status === 'paused' ? 'resume' : 'start',
                      })
                    }
                    className="col-span-2 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-500"
                  >
                    <Play className="h-4 w-4" />
                    {room.timer.status === 'paused' ? t.timer.resume : t.timer.start}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onAction('TEACHER_TIMER_CONTROL', { command: 'add_minute' })}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <Plus className="h-4 w-4" />
                  {t.timer.addMinute}
                </button>

                <button
                  type="button"
                  onClick={() => onAction('TEACHER_END_SESSION')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 px-3 text-xs font-extrabold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                >
                  <Square className="h-3.5 w-3.5" />
                  {t.teacher.endSessionButton}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onAction('TEACHER_SET_PAUSED', { paused: !room.sessionPaused })
                  }
                  className={`col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-extrabold ${
                    room.sessionPaused
                      ? 'bg-emerald-600 text-white'
                      : 'border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                  }`}
                >
                  {room.sessionPaused ? t.teacher.resumeSession : t.teacher.pauseSession}
                </button>

                <button
                  type="button"
                  onClick={() => onAction('TEACHER_TIMER_CONTROL', { command: 'reset' })}
                  className="col-span-2 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.timer.reset}
                </button>
              </div>
            </div>
          </div>

          {/* Projector Step / Timer Selector (never blocks students) */}
          {!projectorMode && (
            <div className="mb-5 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2.5 flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span>{t.teacher.unlockNext}</span>
                <span>{t.timer.syncedNote}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {STAGE_ORDER.map((stageId: StageId) => {
                  const isLive = room.stage === stageId;
                  return (
                    <button
                      key={stageId}
                      type="button"
                      onClick={() => onAction('TEACHER_SET_STAGE', { stage: stageId })}
                      className={`flex min-h-[56px] flex-col items-start justify-between rounded-2xl border-2 p-2.5 text-left transition-all active:scale-95 ${
                        isLive
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-md'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200'
                      }`}
                    >
                      <span className="text-[11px] font-black">Step {t.stages[stageId].num}</span>
                      <span className="text-xs font-extrabold">{t.stages[stageId].short}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live 5 Groups Board (Names + Live Progress + Move / Remove / Re-balance) */}
          <div className="space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white">
                    {students.length} / {room.expectedStudents} {t.teacher.joinedLabel} · 5 Philosophy Groups
                  </h2>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    New & late students are auto-placed in the smallest group.
                  </p>
                </div>

                {!projectorMode && (
                  <button
                    type="button"
                    disabled={students.length === 0}
                    onClick={() => onAction('TEACHER_REBALANCE_GROUPS')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-indigo-600 px-4 text-xs font-black text-white shadow-sm hover:bg-indigo-500 disabled:opacity-40 active:scale-95"
                  >
                    <Scale className="h-4 w-4" />
                    {t.teacher.rebalanceGroups}
                  </button>
                )}
              </div>

              {!projectorMode && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <form
                    className="flex min-w-[240px] flex-1 gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!lateStudentName.trim()) return;
                      onAction('TEACHER_ADD_STUDENT', { name: lateStudentName.trim() });
                      setLateStudentName('');
                    }}
                  >
                    <input
                      type="text"
                      value={lateStudentName}
                      onChange={(e) => setLateStudentName(e.target.value)}
                      placeholder={t.teacher.addLatePlaceholder}
                      className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="submit"
                      disabled={!lateStudentName.trim()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-extrabold text-white disabled:opacity-40 dark:bg-white dark:text-slate-900"
                    >
                      <UserPlus className="h-4 w-4" />
                      {t.teacher.addLateButton}
                    </button>
                  </form>

                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500">
                    {t.teacher.expectedClassSize}:
                    <input
                      type="number"
                      min={5}
                      max={200}
                      value={room.expectedStudents}
                      onChange={(e) =>
                        onAction('TEACHER_SET_EXPECTED_STUDENTS', {
                          count: Number(e.target.value),
                        })
                      }
                      className="min-h-[44px] w-16 rounded-xl border border-slate-300 bg-slate-50 px-2 text-center font-mono text-xs font-black dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                </div>
              )}

              {/* 5 Group Cards */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {PHILOSOPHY_ORDER.map((groupId) => {
                  const members = getGroupMembers(room.students, groupId);
                  const theme = PHILOSOPHY_THEMES[groupId];
                  const groupNum = getGroupNumber(groupId);
                  const prog = getGroupProgress(room, groupId);
                  return (
                    <div
                      key={groupId}
                      className="flex flex-col justify-between rounded-2xl border-2 p-3"
                      style={{
                        borderColor: `${theme.hex}66`,
                        backgroundColor: `${theme.hex}0D`,
                      }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black" style={{ color: theme.hex }}>
                            Group {groupNum} · {t.philosophies[groupId].shortName}
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-black text-white"
                            style={{ backgroundColor: theme.hex }}
                          >
                            {members.length}
                          </span>
                        </div>

                        {/* Group Progress Bar */}
                        <div className="mt-2 space-y-1">
                          <div className="flex justify-between text-[10px] font-extrabold text-slate-500">
                            <span>Progress</span>
                            <span>{prog.completedSteps}/5</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/80 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${prog.percent}%`, backgroundColor: theme.hex }}
                            />
                          </div>
                        </div>

                        <div className="mt-2.5 space-y-2">
                          {members.map((s) => (
                            <div
                              key={s.id}
                              className="rounded-xl border border-slate-200 bg-white p-2 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-900"
                            >
                              <div className="flex items-center justify-between gap-1 font-bold">
                                <span className="truncate">{s.name}</span>
                                <span
                                  className={`h-2 w-2 shrink-0 rounded-full ${
                                    s.connected ? 'bg-emerald-500' : 'bg-slate-300'
                                  }`}
                                />
                              </div>
                              {!projectorMode && (
                                <div className="mt-1.5 flex items-center gap-1">
                                  <select
                                    aria-label={`Move ${s.name} to group`}
                                    value={s.groupId}
                                    onChange={(e) =>
                                      onAction('TEACHER_MOVE_STUDENT', {
                                        studentId: s.id,
                                        groupId: e.target.value,
                                      })
                                    }
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800"
                                  >
                                    {PHILOSOPHY_ORDER.map((targetId) => (
                                      <option key={targetId} value={targetId}>
                                        G{getGroupNumber(targetId)} ·{' '}
                                        {t.philosophies[targetId].shortName}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAction('TEACHER_REMOVE_STUDENT', { studentId: s.id })
                                    }
                                    aria-label={`${t.teacher.removeStudent} ${s.name}`}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                          {members.length === 0 && (
                            <p className="py-2 text-center text-xs text-slate-400">—</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick-Fire Control & Leaderboard */}
            {(room.stage === 'decide' || room.quickFire.active || room.quickFire.revealed) && (
              <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                {!projectorMode && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Flame className="h-5 w-5 text-amber-500" />
                      <h2 className="text-base font-black">{t.teacher.quickFireControls}</h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onAction('TEACHER_QUICKFIRE_START', {
                            questionIndex: room.quickFire.questionIndex,
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-amber-500 px-4 text-xs font-black text-white shadow-sm hover:bg-amber-400"
                      >
                        {t.quickFire.launchQuestion} #{room.quickFire.questionIndex + 1} (10s)
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction('TEACHER_QUICKFIRE_REVEAL')}
                        className="min-h-[44px] rounded-xl bg-emerald-600 px-4 text-xs font-black text-white shadow-sm hover:bg-emerald-500"
                      >
                        {t.quickFire.revealAnswer}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAction('TEACHER_QUICKFIRE_START', {
                            questionIndex:
                              (room.quickFire.questionIndex + 1) % t.quickFireQuestions.length,
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-indigo-600 px-4 text-xs font-black text-white shadow-sm hover:bg-indigo-500"
                      >
                        {t.quickFire.nextQuestion}
                      </button>
                    </div>
                  </div>
                )}

                <QuickFireGame room={room} clockOffsetMs={clockOffsetMs} />
              </div>
            )}

            {/* 5 Group Workspaces Overview */}
            {!projectorMode && (
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h2 className="mb-3 text-lg font-black">{t.teacher.groupProgress}</h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
                  {PHILOSOPHY_ORDER.map((id) => {
                    const g = room.groups[id];
                    const theme = PHILOSOPHY_THEMES[id];
                    const stance = g.whoDecidesStance
                      ? t.models[getManagementModelForTag(g.whoDecidesStance)].name
                      : '—';
                    return (
                      <div
                        key={id}
                        className="flex flex-col justify-between rounded-2xl border p-3.5 dark:border-slate-700"
                        style={{ borderTopWidth: 5, borderTopColor: theme.hex }}
                      >
                        <div className="space-y-2">
                          <div className="text-sm font-black" style={{ color: theme.hex }}>
                            Group {getGroupNumber(id)} · {t.philosophies[id].shortName}
                          </div>
                          <div className="text-[11px] font-bold text-slate-500">
                            Model:{' '}
                            <span className="text-slate-800 dark:text-slate-200">{stance}</span>
                          </div>
                          <div className="text-xs text-slate-700 dark:text-slate-300">
                            <span className="font-bold">Move:</span>{' '}
                            {g.scenarioResponse.trim() || '—'}
                          </div>
                          <div className="text-xs text-slate-700 dark:text-slate-300">
                            <span className="font-bold">Rules ({g.rules.length}/3):</span>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4">
                              {g.rules.map((r) => (
                                <li key={r.id}>{r.text}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <div className="mt-3 border-t border-slate-100 pt-2 text-xs text-amber-700 dark:border-slate-800 dark:text-amber-300">
                          <span className="font-bold">Risk:</span> {g.risk.trim() || '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Share: Presenter Spotlight + Listening Notes */}
            {(room.stage === 'share' || ratingsList.length > 0) && (
              <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                {!projectorMode && (
                  <div>
                    <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      {t.teacher.presenterSelect}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {PHILOSOPHY_ORDER.map((id) => {
                        const active = presenterId === id;
                        const theme = PHILOSOPHY_THEMES[id];
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() =>
                              onAction('TEACHER_SET_PRESENTER', { groupId: id, autoStart: true })
                            }
                            className={`min-h-[48px] rounded-2xl px-4 text-xs font-black transition-all ${
                              active
                                ? 'text-white shadow-md'
                                : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                            }`}
                            style={active ? { backgroundColor: theme.hex } : undefined}
                          >
                            G{getGroupNumber(id)} · {t.philosophies[id].shortName} (1:00)
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div
                  className="rounded-3xl p-6 text-white shadow-lg"
                  style={{
                    background: `linear-gradient(135deg, ${presenterTheme.hex}, ${presenterTheme.hexDark})`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase">
                      {t.shareStage.presentingNow}
                    </span>
                    <div className="flex items-center gap-3 text-sm font-bold">
                      <span>👏 {room.reactionCounts.clap}</span>
                      <span>💡 {room.reactionCounts.idea}</span>
                      <span>❓ {room.reactionCounts.question}</span>
                    </div>
                  </div>
                  <h3 className="mt-2 text-3xl font-black">
                    Group {getGroupNumber(presenterId)} · {t.philosophies[presenterId].name}
                  </h3>
                  <p className="mt-2 text-base font-bold text-white/95">
                    {presenterGroup.scenarioResponse || t.shareStage.noMoveYet}
                  </p>
                  <ol className="mt-3 space-y-1.5 text-sm font-bold">
                    {presenterGroup.rules.map((r, i) => (
                      <li key={r.id}>
                        {i + 1}. {r.text} <span className="opacity-80">[{t.ruleTags[r.tag]}]</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-3 rounded-xl bg-black/20 p-3 text-sm font-bold">
                    Risk: {presenterGroup.risk || t.shareStage.noRiskYet}
                  </p>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-black uppercase tracking-wider text-slate-500">
                    {t.teacher.listeningWall} ({ratingsList.length})
                  </h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {ratingsList.map((r) => (
                      <div
                        key={`${r.studentId}:${r.targetGroupId}`}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        <div className="flex items-center justify-between font-extrabold">
                          <span>
                            {r.studentName} → {t.philosophies[r.targetGroupId].shortName}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-amber-500">
                            <Star className="h-3.5 w-3.5 fill-amber-400" />
                            {r.stars}
                          </span>
                        </div>
                        {r.note && (
                          <p className="mt-1 text-slate-600 dark:text-slate-300">{r.note}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Exit Ticket Class Summary */}
            {(room.stage === 'exit' || exitTickets.length > 0) && (
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black">{t.teacher.exitSummary}</h2>
                  <span className="text-xs font-extrabold text-slate-500">
                    {exitTickets.length}/{students.length} submitted
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {exitAverages.map((row) => {
                    const theme = PHILOSOPHY_THEMES[row.id as PhilosophyId];
                    return (
                      <div key={row.id} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span>{t.philosophies[row.id as PhilosophyId].name}</span>
                          <span className="font-mono">{row.avg}/100</span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${row.avg}%`, backgroundColor: theme.hex }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
