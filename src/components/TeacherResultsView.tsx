import { useState } from 'react';
import { Download, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import {
  PHILOSOPHY_ORDER,
  PHILOSOPHY_THEMES,
  countReadyGroups,
  getGroupMembers,
  getGroupNumber,
  getGroupWriterId,
  getManagementModelForTag,
  isGroupReady,
} from '../../shared/logic';
import type { RoomState } from '../../shared/types';
import { getTranslations } from '../i18n';

interface TeacherResultsViewProps {
  room: RoomState;
  onExportJson: () => void;
  onExportCsv: () => void;
}

export function TeacherResultsView({
  room,
  onExportJson,
  onExportCsv,
}: TeacherResultsViewProps) {
  const t = getTranslations();
  const [tab, setTab] = useState<'during' | 'groups' | 'students'>('during');

  const students = Object.values(room.students).sort((a, b) => a.joinedAt - b.joinedAt);
  const ideas = Object.values(room.ideas);
  const proposals = Object.values(room.proposals);
  const ratings = Object.values(room.ratings);
  const exitTickets = Object.values(room.exitTickets);

  const readyGroups = countReadyGroups(room.students);
  const entryVoted = students.filter((s) => s.entryVote !== null).length;
  const allCardsDone = students.filter((s) => s.cardsFlippedCount >= 3).length;

  return (
    <div className="space-y-5">
      {/* Header + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            {t.resultsView.title}
          </h2>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.resultsView.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-black text-white shadow-sm hover:bg-emerald-500"
          >
            <Download className="h-4 w-4" />
            {t.teacher.exportCsv}
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-black text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-4 w-4" />
            {t.teacher.exportSummary}
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(
          [
            { id: 'during' as const, label: t.resultsView.tabDuring },
            { id: 'groups' as const, label: t.resultsView.tabGroups },
            { id: 'students' as const, label: t.resultsView.tabStudents },
          ]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[48px] rounded-2xl px-4 text-xs font-black transition-all ${
              tab === item.id
                ? 'bg-indigo-600 text-white shadow-md'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: During Lesson Live Matrix */}
      {tab === 'during' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Joined', val: `${students.length}/${room.expectedStudents}` },
              { label: 'Groups Ready', val: `${readyGroups}/5` },
              { label: 'Entry Votes', val: `${entryVoted}/${students.length}` },
              { label: '3 Cards Read', val: `${allCardsDone}/${students.length}` },
              { label: 'Ideas Written', val: `${ideas.length}` },
              { label: 'Exit Tickets', val: `${exitTickets.length}/${students.length}` },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  {kpi.label}
                </div>
                <div className="mt-1 font-mono text-2xl font-black text-slate-900 dark:text-white">
                  {kpi.val}
                </div>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Group</th>
                  <th className="px-3 py-3">Ready</th>
                  <th className="px-3 py-3">Decide Writer</th>
                  <th className="px-3 py-3">Build Writer</th>
                  <th className="px-3 py-3">Ideas</th>
                  <th className="px-3 py-3">Move</th>
                  <th className="px-3 py-3">Rules / Risk</th>
                  <th className="px-3 py-3">Quick-Fire</th>
                  <th className="px-3 py-3">Avg Stars</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {PHILOSOPHY_ORDER.map((id) => {
                  const members = getGroupMembers(room.students, id);
                  const ready = isGroupReady(room.students, id);
                  const decideWriterId = getGroupWriterId(room.students, id, 'decide');
                  const buildWriterId = getGroupWriterId(room.students, id, 'build');
                  const groupIdeas = ideas.filter((i) => i.groupId === id);
                  const g = room.groups[id];
                  const gRatings = ratings.filter((r) => r.targetGroupId === id);
                  const avgStars =
                    gRatings.length > 0
                      ? (
                          gRatings.reduce((acc, r) => acc + r.stars, 0) / gRatings.length
                        ).toFixed(1)
                      : '—';

                  return (
                    <tr key={id} className="font-semibold">
                      <td className="px-4 py-3 font-black" style={{ color: PHILOSOPHY_THEMES[id].hex }}>
                        Group {getGroupNumber(id)} · {t.philosophies[id].shortName}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                            ready
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                          }`}
                        >
                          {members.filter((m) => m.arrivedInGroup).length}/{members.length}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        {decideWriterId ? room.students[decideWriterId]?.name : '—'}
                      </td>
                      <td className="px-3 py-3">
                        {buildWriterId ? room.students[buildWriterId]?.name : '—'}
                      </td>
                      <td className="px-3 py-3 font-mono">{groupIdeas.length}</td>
                      <td className="px-3 py-3">{g.scenarioResponse.trim() ? 'Done' : 'Pending'}</td>
                      <td className="px-3 py-3 font-mono">
                        {g.rules.length}/3 · {g.risk.trim() ? 'Risk ✓' : 'No risk'}
                      </td>
                      <td className="px-3 py-3 font-mono font-black">{g.quickFireScore}</td>
                      <td className="px-3 py-3 font-mono">{avgStars}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: All Answers by Group */}
      {tab === 'groups' && (
        <div className="space-y-4">
          {PHILOSOPHY_ORDER.map((id) => {
            const theme = PHILOSOPHY_THEMES[id];
            const g = room.groups[id];
            const members = getGroupMembers(room.students, id);
            const gIdeas = ideas.filter((i) => i.groupId === id);
            const gProps = proposals.filter((p) => p.groupId === id);
            const gRatings = ratings.filter((r) => r.targetGroupId === id);

            return (
              <div
                key={id}
                className="rounded-3xl border-2 bg-white p-5 shadow-sm dark:bg-slate-900"
                style={{ borderColor: `${theme.hex}55` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div>
                    <h3 className="text-lg font-black" style={{ color: theme.hex }}>
                      Group {getGroupNumber(id)} · {t.philosophies[id].name}
                    </h3>
                    <p className="text-xs font-bold text-slate-500">
                      Members: {members.map((m) => m.name).join(', ') || '—'}
                    </p>
                  </div>
                  <span className="rounded-xl bg-slate-100 px-3 py-1 font-mono text-xs font-black dark:bg-slate-800">
                    Quick-Fire: {g.quickFireScore} pts
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Merged Group Answers */}
                  <div className="space-y-2.5 text-sm">
                    <div>
                      <span className="text-xs font-extrabold uppercase text-slate-400">
                        Stance & Scenario First Move
                      </span>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {g.whoDecidesStance
                          ? t.models[getManagementModelForTag(g.whoDecidesStance)].name
                          : '—'}{' '}
                        · {g.scenarioResponse.trim() || '—'}
                      </p>
                      {g.scenarioAuthors.length > 0 && (
                        <p className="text-xs text-slate-500">
                          Contributors: {g.scenarioAuthors.join(', ')}
                        </p>
                      )}
                    </div>

                    <div>
                      <span className="text-xs font-extrabold uppercase text-slate-400">
                        3 Classroom Rules
                      </span>
                      {g.rules.length === 0 ? (
                        <p className="text-xs text-slate-400">—</p>
                      ) : (
                        <ol className="mt-1 space-y-1 text-xs font-semibold">
                          {g.rules.map((r, i) => (
                            <li key={r.id}>
                              {i + 1}. {r.text}{' '}
                              <span className="text-indigo-600 dark:text-indigo-400">
                                [{t.ruleTags[r.tag]}]
                              </span>{' '}
                              {r.authorName && (
                                <span className="text-slate-400">(by {r.authorName})</span>
                              )}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    <div>
                      <span className="text-xs font-extrabold uppercase text-slate-400">
                        Named Risk
                      </span>
                      <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                        {g.risk.trim() || '—'}{' '}
                        {g.riskAuthorName ? `(by ${g.riskAuthorName})` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Ideas & Proposals Log */}
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="font-extrabold uppercase text-slate-400">
                        {t.resultsView.ideasHeading} ({gIdeas.length})
                      </div>
                      <div className="mt-1 space-y-1">
                        {gIdeas.map((idea) => (
                          <div
                            key={idea.id}
                            className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800"
                          >
                            <span className="font-black">
                              [{idea.stageId}] {idea.authorName}
                              {!idea.shared ? ' (private draft)' : ''}:
                            </span>{' '}
                            {idea.text}
                            <span className="ml-2 inline-flex items-center gap-2 text-slate-400">
                              <ThumbsUp className="h-3 w-3" /> {idea.upvotes.length}
                              <ThumbsDown className="h-3 w-3" /> {idea.downvotes.length}
                            </span>
                          </div>
                        ))}
                        {gIdeas.length === 0 && (
                          <p className="text-slate-400">{t.resultsView.noDataYet}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="font-extrabold uppercase text-slate-400">
                        {t.resultsView.proposalsHeading} ({gProps.length})
                      </div>
                      <div className="mt-1 space-y-1">
                        {gProps.map((p) => (
                          <div key={p.id} className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800">
                            <span className="font-black">
                              [{p.kind}] {p.authorName}:
                            </span>{' '}
                            {p.text} {p.accepted ? '✓ Accepted' : ''}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="font-extrabold uppercase text-slate-400">
                        Audience Listening Notes ({gRatings.length})
                      </div>
                      <div className="mt-1 space-y-1">
                        {gRatings.map((r) => (
                          <div
                            key={`${r.studentId}:${r.targetGroupId}`}
                            className="flex items-center justify-between rounded-xl bg-slate-50 p-2 dark:bg-slate-800"
                          >
                            <span>
                              <span className="font-bold">{r.studentName}:</span>{' '}
                              {r.note || '(no note)'}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                              <Star className="h-3 w-3 fill-amber-400" />
                              {r.stars}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: All Answers by Individual Student */}
      {tab === 'students' && (
        <div className="space-y-3">
          {students.length === 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center text-sm font-bold text-slate-400 dark:border-slate-800 dark:bg-slate-900">
              {t.resultsView.noDataYet}
            </div>
          )}
          {students.map((s) => {
            const ticket = room.exitTickets[s.id];
            const sIdeas = ideas.filter((i) => i.studentId === s.id);
            const sRatings = ratings.filter((r) => r.studentId === s.id);
            const groupNum = s.groupId ? getGroupNumber(s.groupId) : null;
            const theme = s.groupId ? PHILOSOPHY_THEMES[s.groupId] : null;

            return (
              <div
                key={s.id}
                className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-slate-900 dark:text-white">
                      {s.name}
                    </span>
                    {s.groupId && theme && groupNum && (
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-black text-white"
                        style={{ backgroundColor: theme.hex }}
                      >
                        Group {groupNum} · {t.philosophies[s.groupId].shortName}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-bold text-slate-500">
                    <span>Entry: {s.entryVote ?? '—'}</span>
                    <span>Cards: {s.cardsFlippedCount}/3</span>
                    <span>Score: {s.score} pts</span>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
                  <div className="space-y-1.5">
                    <div className="font-extrabold uppercase text-slate-400">
                      Ideas & Listening Notes
                    </div>
                    {sIdeas.map((i) => (
                      <div key={i.id} className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800">
                        <span className="font-black">[{i.stageId} idea]:</span> {i.text}
                      </div>
                    ))}
                    {sRatings.map((r) => (
                      <div
                        key={`${r.studentId}:${r.targetGroupId}`}
                        className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800"
                      >
                        <span className="font-black">
                          Rated {t.philosophies[r.targetGroupId].shortName} ({r.stars}★):
                        </span>{' '}
                        {r.note || '—'}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-extrabold uppercase text-slate-400">
                      {t.resultsView.exitPromptsHeading}
                    </div>
                    {ticket ? (
                      <div className="space-y-1 rounded-xl bg-indigo-50/70 p-2.5 dark:bg-indigo-950/30">
                        <div className="font-mono text-[11px] font-bold">
                          Mix:{' '}
                          {PHILOSOPHY_ORDER.map(
                            (id) => `${t.philosophies[id].shortName.slice(0, 4)}:${ticket.mix[id]}`
                          ).join(' · ')}
                        </div>
                        {ticket.prompts.map((ans, idx) => (
                          <div key={idx}>
                            <span className="font-bold">P{idx + 1}:</span> {ans || '—'}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400">Exit ticket not submitted yet.</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
