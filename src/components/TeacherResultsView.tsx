import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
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
import type { RoomState, StageId } from '../../shared/types';
import { getTranslations } from '../i18n';
import { StudentAnswersSection, formatAnswerTime } from './StudentAnswersSection';

interface TeacherResultsViewProps {
  room: RoomState;
  onExportCsv: () => void;
}

type ResultsFilter = 'group' | 'student' | 'step';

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
  const [selectedStep, setSelectedStep] = useState<StageId>('decide');

  const students = Object.values(room.students);
  const exitTickets = Object.values(room.exitTickets);
  const ratings = Object.values(room.ratings);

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
                        {mistakeTally.winner ? getMistakeLabel(mistakeTally.winner) : '—'}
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

      {/* FILTER 2: BY STUDENT (full individual answer cards + detail modal) */}
      {filter === 'student' && <StudentAnswersSection room={room} />}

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
                        Note: “{note.text}” ({formatAnswerTime(note.updatedAt)})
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
    </div>
  );
}
