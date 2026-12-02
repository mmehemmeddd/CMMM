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
  SkipForward,
  SlidersHorizontal,
  Square,
  UserPlus,
  Users,
  Trash2,
} from 'lucide-react';
import {
  PHILOSOPHY_ORDER,
  PHILOSOPHY_THEMES,
  STAGE_ORDER,
  getGroupBuildRiskTally,
  getGroupBuildRulesSummary,
  getGroupMembers,
  getGroupNumber,
  getGroupProgress,
  getGroupRuleTagTally,
} from '../../shared/logic';
import type { ReactionEvent, RoomState, StageId } from '../../shared/types';
import { getTranslations } from '../i18n';
import { CircularTimer } from './CircularTimer';
import { FloatingReactions } from './FloatingReactions';
import { QuickFireGame } from './QuickFireGame';
import { StudentAnswersSection } from './StudentAnswersSection';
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
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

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

  const exportCsv = () => {
    const headers = [
      'StudentName',
      'GroupNumber',
      'Philosophy',
      'CardsChecked',
      'DecideWhoSets',
      'DecideMistake',
      'DecideNoisy',
      'BuildRules',
      'BuildRuleTags',
      'BuildRisk',
      'RatingsGiven',
      'QuickFireScore',
      'ExitSubmitted',
      'ExitMix_Ess',
      'ExitMix_Pro',
      'ExitMix_Rec',
      'ExitMix_Exi',
      'ExitMix_Con',
      'ExitQ1',
      'ExitQ2',
      'ExitQ3',
      'OptionalNotes',
      'LastTapTime',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const optLabel = (qIdx: 0 | 1 | 2, optId?: string) =>
      t.exitQuestions[qIdx].options.find((o) => o.id === optId)?.label ?? '';

    const allRatings = Object.values(room.ratings);

    const rows = students.map((s) => {
      const ticket = room.exitTickets[s.id];
      const moveLabel = t.decideMoveOptions.find((m) => m.id === s.decideMoveChoice)?.label ?? '';
      const mistakeLabel =
        t.decideMistakeOptions.find((m) => m.id === s.decideMistakeChoice)?.label ?? '';
      const ruleLabels = s.buildRuleChoices
        .map((rid) => t.readyRules.find((r) => r.id === rid)?.text ?? rid)
        .join(' | ');
      const ruleTags = s.buildRuleChoices
        .map((rid) => {
          const tag = s.buildRuleTagVotes[rid];
          return tag ? t.ruleTags[tag] : '';
        })
        .join(' | ');
      const riskLabel = t.readyRisks.find((r) => r.id === s.buildRiskChoice)?.label ?? '';
      const ratingsStr = allRatings
        .filter((r) => r.studentId === s.id)
        .map((r) => `G${getGroupNumber(r.targetGroupId)}:${r.stars}*`)
        .join(' | ');
      const notesStr = Object.entries(s.stepNotes ?? {})
        .filter(([, n]) => Boolean(n?.text))
        .map(([st, n]) => `${st}: ${n?.text ?? ''}`)
        .join(' | ');
      const latestTs = Math.max(0, ...Object.values(s.answerTimestamps ?? {}));
      const lastTapIso = latestTs > 0 ? new Date(latestTs).toISOString() : '';

      return [
        s.name,
        getGroupNumber(s.groupId),
        t.philosophies[s.groupId].shortName,
        Object.keys(s.cardChecks).length,
        s.decideDialChoice ? t.ruleTags[s.decideDialChoice] : '',
        mistakeLabel,
        moveLabel,
        ruleLabels,
        ruleTags,
        riskLabel,
        ratingsStr,
        s.score,
        s.exitTicketSubmitted ? 'Yes' : 'No',
        ticket?.mix.essentialism ?? '',
        ticket?.mix.progressivism ?? '',
        ticket?.mix.reconstructionism ?? '',
        ticket?.mix.existentialism ?? '',
        ticket?.mix.constructivism ?? '',
        optLabel(0, ticket?.answers[0]),
        optLabel(1, ticket?.answers[1]),
        optLabel(2, ticket?.answers[2]),
        notesStr,
        lastTapIso,
      ]
        .map(esc)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `philosophy-lab-${room.code}-closed-answers.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const presenterId = room.activePresenterGroupId ?? 'essentialism';
  const presenterTheme = PHILOSOPHY_THEMES[presenterId];
  const presenterRules = getGroupBuildRulesSummary(room, presenterId);
  const presenterRisk = getGroupBuildRiskTally(room, presenterId);
  const presenterRiskObj = t.readyRisks.find((r) => r.id === presenterRisk.winner);

  return (
    <div className="mx-auto max-w-6xl px-3 pb-16 pt-4 sm:px-6">
      <FloatingReactions events={reactions} />

      {/* Top Host Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {t.teacher.dashboardTitle}
          </span>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">
            {room.started
              ? `${t.stages[room.stage].num}. ${t.stages[room.stage].title}`
              : `${students.length} / ${room.expectedStudents} ${t.teacher.joinedLabel}`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('control')}
            className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl px-4 text-xs font-extrabold ${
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
            className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl px-4 text-xs font-extrabold ${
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
            className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl px-4 text-xs font-extrabold ${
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
                onClick={exportCsv}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl bg-emerald-600 px-3 text-xs font-extrabold text-white"
              >
                <Download className="h-4 w-4" />
                {t.teacher.exportCsv}
              </button>
              <button
                type="button"
                onClick={onCreateNewRoom}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3 text-xs font-extrabold text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
              >
                {t.teacher.resetAll}
              </button>
            </>
          )}
        </div>
      </div>

      {viewMode === 'results' ? (
        <TeacherResultsView room={room} onExportCsv={exportCsv} />
      ) : (
        <>
          {/* QR + Room Code + Synced Auto-Advance Timer */}
          <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  {t.teacher.roomCodeLabel}
                </span>
                <div className="font-mono text-5xl font-black tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                  {room.code}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-100 px-3 text-xs font-extrabold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
                    className="col-span-2 inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-base font-black text-white shadow-lg active:scale-[0.98]"
                  >
                    <Play className="h-5 w-5" />
                    {t.teacher.startGroupWork}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onAction('TEACHER_SET_PAUSED', { paused: !room.sessionPaused })
                    }
                    className={`col-span-2 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-black text-white ${
                      room.sessionPaused ? 'bg-emerald-600' : 'bg-amber-500'
                    }`}
                  >
                    {room.sessionPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                    {room.sessionPaused ? t.teacher.resumeSession : t.teacher.pauseSession}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onAction('TEACHER_TIMER_CONTROL', { command: 'add_minute' })}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-extrabold dark:border-slate-700 dark:bg-slate-800"
                >
                  <Plus className="h-4 w-4" />
                  {t.timer.addMinute}
                </button>

                <button
                  type="button"
                  onClick={() => onAction('TEACHER_SKIP_STEP')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-extrabold text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200"
                >
                  <SkipForward className="h-4 w-4" />
                  {t.teacher.skipStep}
                </button>

                <button
                  type="button"
                  onClick={() => onAction('TEACHER_END_SESSION')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 px-3 text-xs font-extrabold text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                >
                  <Square className="h-3.5 w-3.5" />
                  {t.teacher.endSession}
                </button>

                <button
                  type="button"
                  onClick={() => onAction('TEACHER_TIMER_CONTROL', { command: 'reset' })}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.timer.reset}
                </button>
              </div>
            </div>
          </div>

          {/* Step Jump Bar */}
          {!projectorMode && (
            <div className="mb-5 grid grid-cols-5 gap-2 rounded-3xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              {STAGE_ORDER.map((stageId: StageId) => {
                const isLive = room.stage === stageId && room.started;
                return (
                  <button
                    key={stageId}
                    type="button"
                    onClick={() => onAction('TEACHER_SET_STAGE', { stage: stageId })}
                    className={`min-h-[48px] rounded-2xl px-2 text-xs font-black transition-all ${
                      isLive
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {t.stages[stageId].num}. {t.stages[stageId].short}
                  </button>
                );
              })}
            </div>
          )}

          {/* 5 Groups Live Board */}
          <div className="space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  {students.length} / {room.expectedStudents} {t.teacher.joinedLabel} · 5 Groups
                </h2>

                {!projectorMode && (
                  <button
                    type="button"
                    disabled={students.length === 0}
                    onClick={() => onAction('TEACHER_REBALANCE_GROUPS')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-indigo-600 px-4 text-xs font-black text-white disabled:opacity-40"
                  >
                    <Scale className="h-4 w-4" />
                    {t.teacher.rebalanceGroups}
                  </button>
                )}
              </div>

              {!projectorMode && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <form
                    className="flex min-w-[220px] flex-1 gap-2"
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
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-900 px-3 text-xs font-extrabold text-white disabled:opacity-40 dark:bg-white dark:text-slate-900"
                    >
                      <UserPlus className="h-4 w-4" />
                      {t.teacher.addLateButton}
                    </button>
                  </form>
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {PHILOSOPHY_ORDER.map((groupId) => {
                  const members = getGroupMembers(room.students, groupId);
                  const theme = PHILOSOPHY_THEMES[groupId];
                  const groupNum = getGroupNumber(groupId);
                  const prog = getGroupProgress(room, groupId);
                  return (
                    <div
                      key={groupId}
                      className="rounded-2xl border-2 p-3"
                      style={{
                        borderColor: `${theme.hex}66`,
                        backgroundColor: `${theme.hex}0D`,
                      }}
                    >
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

                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/80 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${prog.percent}%`, backgroundColor: theme.hex }}
                        />
                      </div>

                      <div className="mt-2.5 space-y-1.5">
                        {members.map((s) => (
                          <div
                            key={s.id}
                            className="rounded-xl border border-slate-200 bg-white p-2 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-900"
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedStudentId(s.id)}
                              className="flex w-full items-center justify-between gap-1 text-left font-bold hover:text-indigo-600 dark:hover:text-indigo-400"
                              title="View individual answers"
                            >
                              <span className="truncate underline decoration-slate-300 underline-offset-2">{s.name}</span>
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  s.connected ? 'bg-emerald-500' : 'bg-slate-300'
                                }`}
                              />
                            </button>
                            {!projectorMode && (
                              <div className="mt-1 flex items-center gap-1">
                                <select
                                  aria-label={`Move ${s.name}`}
                                  value={s.groupId}
                                  onChange={(e) =>
                                    onAction('TEACHER_MOVE_STUDENT', {
                                      studentId: s.id,
                                      groupId: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-1 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800"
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
                                  className="rounded-lg p-1 text-slate-400 hover:text-rose-600"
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
                  );
                })}
              </div>
            </div>

            {/* Individual Student Answers Live Section (directly visible on Dashboard) */}
            {!projectorMode && (
              <StudentAnswersSection
                room={room}
                selectedStudentId={selectedStudentId}
                onSelectStudent={setSelectedStudentId}
              />
            )}

            {/* Presenter Spotlight on Share Stage */}
            {room.stage === 'share' && (
              <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                {!projectorMode && (
                  <div className="flex flex-wrap gap-2">
                    {PHILOSOPHY_ORDER.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onAction('TEACHER_SET_PRESENTER', { groupId: id })}
                        className={`min-h-[44px] rounded-xl px-3 text-xs font-black ${
                          presenterId === id
                            ? 'text-white shadow-sm'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                        style={
                          presenterId === id
                            ? { backgroundColor: PHILOSOPHY_THEMES[id].hex }
                            : undefined
                        }
                      >
                        G{getGroupNumber(id)} · {t.philosophies[id].shortName}
                      </button>
                    ))}
                  </div>
                )}

                <div
                  className="rounded-3xl p-6 text-white shadow-lg"
                  style={{
                    background: `linear-gradient(135deg, ${presenterTheme.hex}, ${presenterTheme.hexDark})`,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase">
                      Group {getGroupNumber(presenterId)} Present Card
                    </span>
                    <span className="text-sm font-bold">
                      👏 {room.reactionCounts.clap} · 💡 {room.reactionCounts.idea} · ❓{' '}
                      {room.reactionCounts.question}
                    </span>
                  </div>
                  <h3 className="mt-2 text-2xl font-black">{t.philosophies[presenterId].name}</h3>
                  <ol className="mt-3 space-y-1.5 text-sm font-bold">
                    {presenterRules.topRules.map((rid, i) => {
                      const rObj = t.readyRules.find((r) => r.id === rid);
                      if (!rObj) return null;
                      const tag = getGroupRuleTagTally(
                        room,
                        presenterId,
                        rid,
                        rObj.defaultTag
                      ).winner;
                      return (
                        <li key={rid}>
                          {i + 1}. {rObj.emoji} {rObj.text} [{t.ruleTags[tag ?? rObj.defaultTag]}]
                        </li>
                      );
                    })}
                  </ol>
                  <p className="mt-3 text-sm font-black">
                    Risk: {presenterRiskObj ? `${presenterRiskObj.emoji} ${presenterRiskObj.label}` : '—'}
                  </p>
                </div>
              </div>
            )}

            {/* Bonus Quick-Fire Control */}
            {!projectorMode && (
              <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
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
                      className="min-h-[44px] rounded-xl bg-amber-500 px-3 text-xs font-black text-white"
                    >
                      {t.quickFire.launchQuestion} #{room.quickFire.questionIndex + 1}
                    </button>
                    <button
                      type="button"
                      onClick={() => onAction('TEACHER_QUICKFIRE_REVEAL')}
                      className="min-h-[44px] rounded-xl bg-emerald-600 px-3 text-xs font-black text-white"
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
                      className="min-h-[44px] rounded-xl bg-indigo-600 px-3 text-xs font-black text-white"
                    >
                      {t.quickFire.nextQuestion}
                    </button>
                  </div>
                </div>
                <QuickFireGame room={room} clockOffsetMs={clockOffsetMs} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
