import { useState } from 'react';
import { Download, Printer, Star, User, X } from 'lucide-react';
import {
  PHILOSOPHY_ORDER,
  PHILOSOPHY_THEMES,
  getGroupBuildRiskTally,
  getGroupBuildRulesSummary,
  getGroupDecideDialTally,
  getGroupDecideMistakeTally,
  getGroupDecideMoveTally,
  getGroupMembers,
  getGroupNumber,
  getGroupProgress,
  getGroupRuleTagTally,
} from '../../shared/logic';
import type { RoomState, StageId, Student } from '../../shared/types';
import { getTranslations } from '../i18n';

interface TeacherResultsViewProps {
  room: RoomState;
  onExportCsv: () => void;
}

type ResultsFilter = 'group' | 'student' | 'step';

function formatTime(ms?: number): string {
  if (!ms) return '—';
  return new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function CompletionRing({ percent, colorHex }: { percent: number; colorHex: string }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
      <svg width="48" height="48" className="-rotate-90">
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          className="text-slate-200 dark:text-slate-700"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={colorHex}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - percent / 100)}
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-black">{percent}%</span>
    </div>
  );
}

export function TeacherResultsView({ room, onExportCsv }: TeacherResultsViewProps) {
  const t = getTranslations();
  const [filter, setFilter] = useState<ResultsFilter>('group');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [selectedStep, setSelectedStep] = useState<StageId>('decide');

  const students = Object.values(room.students);
  const exitTickets = Object.values(room.exitTickets);
  const ratings = Object.values(room.ratings);

  const selectedStudent: Student | null = selectedStudentId
    ? room.students[selectedStudentId] ?? null
    : null;

  const countExitOption = (qIdx: 0 | 1 | 2, optId: string) =>
    exitTickets.filter((et) => et.answers[qIdx] === optId).length;

  const getMoveLabel = (id: string | null) =>
    t.decideMoveOptions.find((m) => m.id === id)?.label ?? id ?? '—';

  const getMistakeLabel = (id: string | null) =>
    t.decideMistakeOptions.find((m) => m.id === id)?.label ?? id ?? '—';

  const getRiskLabel = (id: string | null) =>
    t.readyRisks.find((r) => r.id === id)?.label ?? id ?? '—';

  const getRuleLabel = (id: string) =>
    t.readyRules.find((r) => r.id === id)?.text ?? id;

  return (
    <div className="space-y-4">
      {/* Header + Filter Tabs + Print / CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            Live Results (All Closed Answers)
          </h2>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {students.length} students · {exitTickets.length} exit tickets
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                ['group', t.teacher.filterByGroup],
                ['student', t.teacher.filterByStudent],
                ['step', t.teacher.filterByStep],
              ] as [ResultsFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-4 w-4" />
            {t.teacher.printSummary}
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-black text-white shadow-sm hover:bg-emerald-500"
          >
            <Download className="h-4 w-4" />
            {t.teacher.exportCsv}
          </button>
        </div>
      </div>

      {/* FILTER 1: BY GROUP */}
      {filter === 'group' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {PHILOSOPHY_ORDER.map((id) => {
            const theme = PHILOSOPHY_THEMES[id];
            const members = getGroupMembers(room.students, id);
            const prog = getGroupProgress(room, id);
            const dialTally = getGroupDecideDialTally(room, id);
            const mistakeTally = getGroupDecideMistakeTally(room, id);
            const moveTally = getGroupDecideMoveTally(room, id);
            const rulesSummary = getGroupBuildRulesSummary(room, id);
            const riskTally = getGroupBuildRiskTally(room, id);
            const groupRatings = ratings.filter((r) => r.targetGroupId === id);
            const avgStars =
              groupRatings.length > 0
                ? (
                    groupRatings.reduce((acc, r) => acc + r.stars, 0) / groupRatings.length
                  ).toFixed(1)
                : '—';

            return (
              <div
                key={id}
                className="rounded-2xl border-2 bg-white p-4 shadow-sm dark:bg-slate-900"
                style={{ borderColor: theme.hex }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span
                      className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black text-white"
                      style={{ backgroundColor: theme.hex }}
                    >
                      Group {getGroupNumber(id)} · {t.philosophies[id].name}
                    </span>
                    <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {members.length} members · ★ {avgStars} ({groupRatings.length})
                    </p>
                  </div>
                  <CompletionRing percent={prog.percent} colorHex={theme.hex} />
                </div>

                {/* Live Vote Bars */}
                <div className="mt-3 space-y-2 text-xs">
                  <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                    <p className="font-bold text-slate-700 dark:text-slate-200">
                      1. {t.decideStage.q1Title}:{' '}
                      <span className="font-black text-indigo-600 dark:text-indigo-400">
                        {dialTally.winner ? t.ruleTags[dialTally.winner] : '—'}
                      </span>
                    </p>
                    <p className="mt-1 font-bold text-slate-700 dark:text-slate-200">
                      2. {t.decideStage.q2Title}:{' '}
                      <span className="font-black text-indigo-600 dark:text-indigo-400">
                        {getMoveLabel(null) && mistakeTally.winner
                          ? getMistakeLabel(mistakeTally.winner)
                          : '—'}
                      </span>
                    </p>
                    <p className="mt-1 font-bold text-slate-700 dark:text-slate-200">
                      3. {t.decideStage.q3Title}:{' '}
                      <span className="font-black text-indigo-600 dark:text-indigo-400">
                        {moveTally.winner ? getMoveLabel(moveTally.winner) : '—'}
                      </span>
                    </p>
                  </div>

                  {/* Vote distribution bars for Q3 */}
                  <div className="space-y-1">
                    {t.decideMoveOptions.map((opt) => {
                      const count = moveTally.counts[opt.id] ?? 0;
                      const pct =
                        moveTally.totalVotes > 0
                          ? Math.round((count / moveTally.totalVotes) * 100)
                          : 0;
                      return (
                        <div key={opt.id} className="flex items-center gap-2">
                          <span className="w-28 truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            {opt.label}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, backgroundColor: theme.hex }}
                            />
                          </div>
                          <span className="w-8 text-right font-mono text-[11px] font-bold">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Top 3 Rules + Risk */}
                  <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                    <p className="font-bold text-slate-700 dark:text-slate-200">
                      Rules ({rulesSummary.topRules.length}/3):{' '}
                      {rulesSummary.topRules.length > 0
                        ? rulesSummary.topRules
                            .map((rId) => {
                              const tag = getGroupRuleTagTally(room, id, rId).winner;
                              return `${getRuleLabel(rId)} (${tag ? t.ruleTags[tag] : '—'})`;
                            })
                            .join(' · ')
                        : '—'}
                    </p>
                    <p className="mt-1 font-bold text-slate-700 dark:text-slate-200">
                      Risk:{' '}
                      <span className="font-black text-rose-600 dark:text-rose-400">
                        {riskTally.winner ? getRiskLabel(riskTally.winner) : '—'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FILTER 2: BY STUDENT (with tap-to-inspect detail view) */}
      {filter === 'student' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-bold">Student</th>
                  <th className="py-2 pr-3 font-bold">Group</th>
                  <th className="py-2 pr-3 font-bold">Decide (Q1 / Q2 / Q3)</th>
                  <th className="py-2 pr-3 font-bold">Rules & Risk</th>
                  <th className="py-2 font-bold">Last Tap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {students.map((s) => {
                  const theme = PHILOSOPHY_THEMES[s.groupId];
                  const latestTs = Math.max(
                    0,
                    ...Object.values(s.answerTimestamps ?? {})
                  );
                  return (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedStudentId(s.id)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="py-2.5 pr-3 font-black text-indigo-600 dark:text-indigo-400">
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5" />
                          {s.name}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-black text-white"
                          style={{ backgroundColor: theme.hex }}
                        >
                          G{getGroupNumber(s.groupId)} {t.philosophies[s.groupId].shortName}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-200">
                        {s.decideDialChoice ? t.ruleTags[s.decideDialChoice] : '—'} ·{' '}
                        {getMistakeLabel(s.decideMistakeChoice)} ·{' '}
                        {getMoveLabel(s.decideMoveChoice)}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-200">
                        {s.buildRuleChoices.length}/3 · {getRiskLabel(s.buildRiskChoice)}
                      </td>
                      <td className="py-2.5 font-mono text-[11px] text-slate-500">
                        {latestTs > 0 ? formatTime(latestTs) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FILTER 3: BY STEP */}
      {filter === 'step' && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap gap-2 print:hidden">
            {(['read', 'decide', 'build', 'share', 'exit'] as StageId[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSelectedStep(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  selectedStep === st
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {t.stages[st].short}
              </button>
            ))}
          </div>

          <div className="space-y-2 text-xs">
            {students.map((s) => {
              const note = s.stepNotes?.[selectedStep];
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 dark:border-slate-800"
                >
                  <div>
                    <span className="font-black text-slate-900 dark:text-white">{s.name}</span>
                    <span className="ml-2 text-slate-500">
                      (G{getGroupNumber(s.groupId)})
                    </span>
                    {note && (
                      <p className="mt-0.5 text-[11px] italic text-indigo-600 dark:text-indigo-400">
                        Note: “{note.text}” ({formatTime(note.updatedAt)})
                      </p>
                    )}
                  </div>
                  <div className="text-right font-medium text-slate-700 dark:text-slate-200">
                    {selectedStep === 'read' &&
                      `${Object.keys(s.cardChecks).length}/3 cards`}
                    {selectedStep === 'decide' &&
                      `${s.decideDialChoice ? t.ruleTags[s.decideDialChoice] : '—'} | ${getMistakeLabel(s.decideMistakeChoice)} | ${getMoveLabel(s.decideMoveChoice)}`}
                    {selectedStep === 'build' &&
                      `${s.buildRuleChoices.map(getRuleLabel).join(', ') || '—'} | ${getRiskLabel(s.buildRiskChoice)}`}
                    {selectedStep === 'share' &&
                      `${ratings.filter((r) => r.studentId === s.id).length} ratings`}
                    {selectedStep === 'exit' &&
                      (s.exitTicketSubmitted ? 'Submitted ✓' : 'Pending')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Exit Ticket Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-black text-slate-900 dark:text-white">
          Exit Ticket Summary ({exitTickets.length})
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          {t.exitQuestions.map((q, qIdx) => (
            <div
              key={q.id}
              className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <p className="text-xs font-black text-slate-800 dark:text-slate-100">
                {q.question}
              </p>
              <div className="mt-2 space-y-1.5">
                {q.options.map((opt) => {
                  const count = countExitOption(qIdx as 0 | 1 | 2, opt.id);
                  const pct =
                    exitTickets.length > 0
                      ? Math.round((count / exitTickets.length) * 100)
                      : 0;
                  return (
                    <div key={opt.id} className="text-xs">
                      <div className="flex justify-between font-semibold">
                        <span>
                          {opt.emoji} {opt.label}
                        </span>
                        <span className="font-mono">{count}</span>
                      </div>
                      <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:hidden">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {selectedStudent.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Group {getGroupNumber(selectedStudent.groupId)} ·{' '}
                  {t.philosophies[selectedStudent.groupId].name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="font-bold">
                  Who decides rules: {selectedStudent.decideDialChoice ? t.ruleTags[selectedStudent.decideDialChoice] : '—'}{' '}
                  <span className="font-mono text-[10px] text-slate-400">
                    ({formatTime(selectedStudent.answerTimestamps?.decideDial)})
                  </span>
                </p>
                <p className="mt-1 font-bold">
                  Student mistake: {getMistakeLabel(selectedStudent.decideMistakeChoice)}{' '}
                  <span className="font-mono text-[10px] text-slate-400">
                    ({formatTime(selectedStudent.answerTimestamps?.decideMistake)})
                  </span>
                </p>
                <p className="mt-1 font-bold">
                  Noisy class: {getMoveLabel(selectedStudent.decideMoveChoice)}{' '}
                  <span className="font-mono text-[10px] text-slate-400">
                    ({formatTime(selectedStudent.answerTimestamps?.decideMove)})
                  </span>
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="font-bold">
                  Picked rules:{' '}
                  {selectedStudent.buildRuleChoices.map(getRuleLabel).join(', ') || '—'}{' '}
                  <span className="font-mono text-[10px] text-slate-400">
                    ({formatTime(selectedStudent.answerTimestamps?.buildRules)})
                  </span>
                </p>
                <p className="mt-1 font-bold">
                  Risk: {getRiskLabel(selectedStudent.buildRiskChoice)}{' '}
                  <span className="font-mono text-[10px] text-slate-400">
                    ({formatTime(selectedStudent.answerTimestamps?.buildRisk)})
                  </span>
                </p>
              </div>

              {Object.entries(selectedStudent.stepNotes ?? {}).length > 0 && (
                <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-950/40">
                  <p className="font-black text-indigo-800 dark:text-indigo-200">
                    Optional Notes:
                  </p>
                  {Object.entries(selectedStudent.stepNotes ?? {}).map(([st, note]) =>
                    note ? (
                      <p key={st} className="mt-1 text-indigo-700 dark:text-indigo-300">
                        <span className="font-bold uppercase">{st}:</span> “{note.text}”{' '}
                        <span className="font-mono text-[10px]">
                          ({formatTime(note.updatedAt)})
                        </span>
                      </p>
                    ) : null
                  )}
                </div>
              )}

              <div className="flex items-center gap-1.5 text-slate-500">
                <Star className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  Ratings given:{' '}
                  {ratings.filter((r) => r.studentId === selectedStudent.id).length} · Exit
                  ticket: {selectedStudent.exitTicketSubmitted ? 'Submitted' : 'Pending'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
