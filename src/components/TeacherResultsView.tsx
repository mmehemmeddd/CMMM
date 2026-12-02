import { Download, Star } from 'lucide-react';
import {
  PHILOSOPHY_ORDER,
  PHILOSOPHY_THEMES,
  getGroupBuildRiskTally,
  getGroupBuildRulesSummary,
  getGroupDecideDialTally,
  getGroupDecideMoveTally,
  getGroupMembers,
  getGroupNumber,
  getGroupProgress,
  getGroupRuleTagTally,
} from '../../shared/logic';
import type { RoomState } from '../../shared/types';
import { getTranslations } from '../i18n';

interface TeacherResultsViewProps {
  room: RoomState;
  onExportCsv: () => void;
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
  const students = Object.values(room.students);
  const exitTickets = Object.values(room.exitTickets);
  const ratings = Object.values(room.ratings);

  const countExitOption = (qIdx: 0 | 1 | 2, optId: string) =>
    exitTickets.filter((et) => et.answers[qIdx] === optId).length;

  return (
    <div className="space-y-5">
      {/* Header + CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            Live Results (All Closed Answers)
          </h2>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {students.length} students · {exitTickets.length} exit tickets
          </p>
        </div>
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-emerald-600 px-4 text-xs font-black text-white shadow-sm hover:bg-emerald-500"
        >
          <Download className="h-4 w-4" />
          {t.teacher.exportCsv}
        </button>
      </div>

      {/* Per-Group Completion Rings & Live Question Bars */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {PHILOSOPHY_ORDER.map((id) => {
          const theme = PHILOSOPHY_THEMES[id];
          const members = getGroupMembers(room.students, id);
          const prog = getGroupProgress(room, id);
          const moveTally = getGroupDecideMoveTally(room, id);
          const dialTally = getGroupDecideDialTally(room, id);
          const rulesSummary = getGroupBuildRulesSummary(room, id);
          const riskTally = getGroupBuildRiskTally(room, id);

          const moveWinnerObj = t.decideMoveOptions.find((m) => m.id === moveTally.winner);
          const riskWinnerObj = t.readyRisks.find((r) => r.id === riskTally.winner);
          const gRatings = ratings.filter((r) => r.targetGroupId === id);
          const avgStars =
            gRatings.length > 0
              ? (gRatings.reduce((acc, r) => acc + r.stars, 0) / gRatings.length).toFixed(1)
              : '—';

          return (
            <div
              key={id}
              className="rounded-3xl border-2 bg-white p-4 shadow-sm dark:bg-slate-900"
              style={{ borderColor: `${theme.hex}55` }}
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-black" style={{ color: theme.hex }}>
                    Group {getGroupNumber(id)} · {t.philosophies[id].name}
                  </h3>
                  <p className="text-xs font-bold text-slate-500">
                    {members.length} members · Avg rating: {avgStars}{' '}
                    {avgStars !== '—' && <Star className="inline h-3.5 w-3.5 fill-amber-400 text-amber-500" />}
                  </p>
                </div>
                <CompletionRing percent={prog.percent} colorHex={theme.hex} />
              </div>

              <div className="mt-3 space-y-3 text-xs">
                {/* Decide Q1 */}
                <div>
                  <div className="flex justify-between font-extrabold">
                    <span>Decide Q1 · Top Move</span>
                    <span className="text-slate-400">
                      {moveTally.totalVotes}/{members.length} answered
                    </span>
                  </div>
                  <div className="mt-1 font-bold text-slate-800 dark:text-slate-100">
                    {moveWinnerObj ? `${moveWinnerObj.emoji} ${moveWinnerObj.label}` : '—'}
                  </div>
                  <div className="mt-1 space-y-1">
                    {t.decideMoveOptions.map((opt) => {
                      const v = moveTally.counts[opt.id] ?? 0;
                      const pct =
                        moveTally.totalVotes > 0 ? Math.round((v / moveTally.totalVotes) * 100) : 0;
                      if (v === 0) return null;
                      return (
                        <div key={opt.id} className="flex items-center gap-2">
                          <span className="w-32 truncate text-[11px]">{opt.label}</span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, backgroundColor: theme.hex }}
                            />
                          </div>
                          <span className="w-6 text-right font-mono text-[11px]">{v}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Decide Q2 Dial */}
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800">
                  <span className="font-extrabold">Who decides:</span>
                  <span className="font-black" style={{ color: theme.hex }}>
                    {dialTally.winner ? t.ruleTags[dialTally.winner] : '—'} (
                    {dialTally.totalVotes}/{members.length})
                  </span>
                </div>

                {/* Build Top 3 Rules + Risk */}
                <div>
                  <div className="flex justify-between font-extrabold">
                    <span>Build · Top 3 Rules</span>
                    <span className="text-slate-400">
                      {rulesSummary.totalVoters}/{members.length} answered
                    </span>
                  </div>
                  {rulesSummary.topRules.length === 0 ? (
                    <p className="text-slate-400">—</p>
                  ) : (
                    <ul className="mt-1 space-y-1">
                      {rulesSummary.topRules.map((rid) => {
                        const rObj = t.readyRules.find((r) => r.id === rid);
                        if (!rObj) return null;
                        const tag = getGroupRuleTagTally(room, id, rid, rObj.defaultTag).winner;
                        return (
                          <li key={rid} className="font-semibold">
                            {rObj.emoji} {rObj.text}{' '}
                            <span className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400">
                              [{t.ruleTags[tag ?? rObj.defaultTag]}]
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2 dark:bg-amber-950/40">
                  <span className="font-extrabold text-amber-900 dark:text-amber-200">
                    Risk ({riskTally.totalVotes}/{members.length}):
                  </span>
                  <span className="font-black text-amber-800 dark:text-amber-100">
                    {riskWinnerObj ? `${riskWinnerObj.emoji} ${riskWinnerObj.label}` : '—'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Exit Ticket Live Bars */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-black text-slate-900 dark:text-white">
          Exit Ticket · Live Bars ({exitTickets.length}/{students.length} answered)
        </h3>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {t.exitQuestions.map((eq, qIdx) => (
            <div
              key={eq.id}
              className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div className="text-xs font-black text-slate-900 dark:text-white">
                {eq.question}
              </div>
              <div className="mt-2.5 space-y-2">
                {eq.options.map((opt) => {
                  const cnt = countExitOption(qIdx as 0 | 1 | 2, opt.id);
                  const pct =
                    exitTickets.length > 0 ? Math.round((cnt / exitTickets.length) * 100) : 0;
                  return (
                    <div key={opt.id} className="space-y-0.5 text-[11px]">
                      <div className="flex justify-between font-bold">
                        <span className="truncate">
                          {opt.emoji} {opt.label}
                        </span>
                        <span className="font-mono">{cnt}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white dark:bg-slate-900">
                        <div
                          className="h-full rounded-full bg-indigo-600"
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
