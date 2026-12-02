import { useMemo, useState } from 'react';
import { Eye, Search, Star, User, X } from 'lucide-react';
import { PHILOSOPHY_ORDER, PHILOSOPHY_THEMES, getGroupNumber } from '../../shared/logic';
import type { PhilosophyId, RoomState, Student } from '../../shared/types';
import { getTranslations } from '../i18n';

interface StudentAnswersSectionProps {
  room: RoomState;
  selectedStudentId?: string | null;
  onSelectStudent?: (studentId: string | null) => void;
}

export function formatAnswerTime(ms?: number): string {
  if (!ms) return '—';
  return new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function StudentDetailModal({
  room,
  student,
  onClose,
}: {
  room: RoomState;
  student: Student;
  onClose: () => void;
}) {
  const t = getTranslations();
  const ratings = Object.values(room.ratings).filter((r) => r.studentId === student.id);
  const ticket = room.exitTickets[student.id];
  const theme = PHILOSOPHY_THEMES[student.groupId];

  const getMoveLabel = (id: string | null) =>
    t.decideMoveOptions.find((m) => m.id === id)?.label ?? id ?? '—';
  const getMistakeLabel = (id: string | null) =>
    t.decideMistakeOptions.find((m) => m.id === id)?.label ?? id ?? '—';
  const getRiskLabel = (id: string | null) =>
    t.readyRisks.find((r) => r.id === id)?.label ?? id ?? '—';
  const getRuleLabel = (id: string) =>
    t.readyRules.find((r) => r.id === id)?.text ?? id;
  const exitLabel = (qIdx: 0 | 1 | 2, optId?: string) =>
    t.exitQuestions[qIdx].options.find((o) => o.id === optId)?.label ?? '—';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              {student.name}
            </h3>
            <span
              className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black text-white"
              style={{ backgroundColor: theme.hex }}
            >
              Group {getGroupNumber(student.groupId)} · {t.philosophies[student.groupId].name}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student details"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 space-y-2.5 text-xs">
          {/* Step 1: Read */}
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="font-black text-slate-500 uppercase text-[10px]">Step 1 · Read</p>
            <p className="mt-1 font-bold">
              Cards checked: {Object.keys(student.cardChecks).length}/3 (
              {Object.entries(student.cardChecks)
                .map(([cid, st]) => `${cid}: ${st === 'got_it' ? 'Got it' : 'Not sure'}`)
                .join(', ') || 'None yet'}
              )
            </p>
          </div>

          {/* Step 2: Decide */}
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="font-black text-slate-500 uppercase text-[10px]">Step 2 · Decide</p>
            <p className="mt-1 font-bold">
              1. Who decides rules:{' '}
              {student.decideDialChoice ? t.ruleTags[student.decideDialChoice] : '—'}{' '}
              <span className="font-mono text-[10px] text-slate-400">
                ({formatAnswerTime(student.answerTimestamps?.decideDial)})
              </span>
            </p>
            <p className="mt-1 font-bold">
              2. Student mistake: {getMistakeLabel(student.decideMistakeChoice)}{' '}
              <span className="font-mono text-[10px] text-slate-400">
                ({formatAnswerTime(student.answerTimestamps?.decideMistake)})
              </span>
            </p>
            <p className="mt-1 font-bold">
              3. Noisy class: {getMoveLabel(student.decideMoveChoice)}{' '}
              <span className="font-mono text-[10px] text-slate-400">
                ({formatAnswerTime(student.answerTimestamps?.decideMove)})
              </span>
            </p>
          </div>

          {/* Step 3: Build */}
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="font-black text-slate-500 uppercase text-[10px]">Step 3 · Build</p>
            <p className="mt-1 font-bold">
              Picked rules:{' '}
              {student.buildRuleChoices.length > 0
                ? student.buildRuleChoices
                    .map((rid) => {
                      const tag = student.buildRuleTagVotes[rid];
                      return `${getRuleLabel(rid)}${tag ? ` [${t.ruleTags[tag]}]` : ''}`;
                    })
                    .join(' · ')
                : '—'}{' '}
              <span className="font-mono text-[10px] text-slate-400">
                ({formatAnswerTime(student.answerTimestamps?.buildRules)})
              </span>
            </p>
            <p className="mt-1 font-bold">
              Risk: {getRiskLabel(student.buildRiskChoice)}{' '}
              <span className="font-mono text-[10px] text-slate-400">
                ({formatAnswerTime(student.answerTimestamps?.buildRisk)})
              </span>
            </p>
          </div>

          {/* Step 4: Share & Step 5: Exit */}
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="font-black text-slate-500 uppercase text-[10px]">Step 4 · Share & Step 5 · Exit</p>
            <p className="mt-1 flex items-center gap-1 font-bold">
              <Star className="h-3.5 w-3.5 text-amber-500" />
              Ratings given:{' '}
              {ratings.length > 0
                ? ratings
                    .map((r) => `G${getGroupNumber(r.targetGroupId)} (${r.stars}★)`)
                    .join(', ')
                : 'None yet'}
            </p>
            {ticket ? (
              <div className="mt-1.5 space-y-1">
                <p className="font-bold">
                  Exit Q1: {exitLabel(0, ticket.answers[0])} · Q2: {exitLabel(1, ticket.answers[1])} · Q3:{' '}
                  {exitLabel(2, ticket.answers[2])}
                </p>
                <p className="text-[11px] text-slate-500">
                  Mix: Ess {ticket.mix.essentialism}% · Pro {ticket.mix.progressivism}% · Rec{' '}
                  {ticket.mix.reconstructionism}% · Exi {ticket.mix.existentialism}% · Con{' '}
                  {ticket.mix.constructivism}%
                </p>
              </div>
            ) : (
              <p className="mt-1 font-bold text-slate-400">Exit ticket: Pending</p>
            )}
          </div>

          {Object.entries(student.stepNotes ?? {}).length > 0 && (
            <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-950/40">
              <p className="font-black text-indigo-800 dark:text-indigo-200">
                Optional “Why?” Notes:
              </p>
              {Object.entries(student.stepNotes ?? {}).map(([st, note]) =>
                note ? (
                  <p key={st} className="mt-1 text-indigo-700 dark:text-indigo-300">
                    <span className="font-bold uppercase">{st}:</span> “{note.text}”{' '}
                    <span className="font-mono text-[10px]">
                      ({formatAnswerTime(note.updatedAt)})
                    </span>
                  </p>
                ) : null
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function StudentAnswersSection({
  room,
  selectedStudentId,
  onSelectStudent,
}: StudentAnswersSectionProps) {
  const t = getTranslations();
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | PhilosophyId>('all');
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(null);

  const effectiveSelectedId =
    selectedStudentId !== undefined ? selectedStudentId : localSelectedId;
  const setSelected = onSelectStudent ?? setLocalSelectedId;

  const students = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(room.students)
      .filter((s) => {
        if (groupFilter !== 'all' && s.groupId !== groupFilter) return false;
        if (q && !s.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.joinedAt - b.joinedAt);
  }, [room.students, search, groupFilter]);

  const getMoveLabel = (id: string | null) =>
    t.decideMoveOptions.find((m) => m.id === id)?.label ?? id ?? '—';
  const getMistakeLabel = (id: string | null) =>
    t.decideMistakeOptions.find((m) => m.id === id)?.label ?? id ?? '—';
  const getRiskLabel = (id: string | null) =>
    t.readyRisks.find((r) => r.id === id)?.label ?? id ?? '—';
  const getRuleLabel = (id: string) =>
    t.readyRules.find((r) => r.id === id)?.text ?? id;
  const exitLabel = (qIdx: 0 | 1 | 2, optId?: string) =>
    t.exitQuestions[qIdx].options.find((o) => o.id === optId)?.label ?? '—';

  const detailStudent = effectiveSelectedId
    ? room.students[effectiveSelectedId] ?? null
    : null;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            Individual Student Answers ({Object.keys(room.students).length})
          </h2>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Live answers for every student separately · tap any student for full detail
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student…"
              className="h-9 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <select
            aria-label="Filter by group"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as 'all' | PhilosophyId)}
            className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">All 5 Groups</option>
            {PHILOSOPHY_ORDER.map((id) => (
              <option key={id} value={id}>
                G{getGroupNumber(id)} · {t.philosophies[id].shortName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {students.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-slate-200 py-6 text-center text-xs font-bold text-slate-400 dark:border-slate-800">
          No students matching filter yet.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {students.map((s) => {
            const theme = PHILOSOPHY_THEMES[s.groupId];
            const ticket = room.exitTickets[s.id];
            const notes = Object.entries(s.stepNotes ?? {}).filter(([, n]) => Boolean(n?.text));
            const latestTs = Math.max(0, ...Object.values(s.answerTimestamps ?? {}));
            const ratingCount = Object.values(room.ratings).filter(
              (r) => r.studentId === s.id
            ).length;

            return (
              <div
                key={s.id}
                onClick={() => setSelected(s.id)}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs transition hover:border-indigo-400 hover:bg-white dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-500"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        s.connected ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                    <span className="inline-flex items-center gap-1 truncate text-sm font-black text-slate-900 dark:text-white">
                      <User className="h-3.5 w-3.5 text-indigo-500" />
                      {s.name}
                    </span>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black text-white"
                      style={{ backgroundColor: theme.hex }}
                    >
                      G{getGroupNumber(s.groupId)} {t.philosophies[s.groupId].shortName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                    <span>{latestTs > 0 ? formatAnswerTime(latestTs) : '—'}</span>
                    <Eye className="h-3.5 w-3.5 text-indigo-500" />
                  </div>
                </div>

                <div className="mt-2.5 space-y-1 text-slate-700 dark:text-slate-200">
                  <div>
                    <span className="font-bold text-slate-500">1. Read:</span>{' '}
                    {Object.keys(s.cardChecks).length}/3 cards ·{' '}
                    <span className="font-bold text-slate-500">4. Share:</span> {ratingCount} ratings
                  </div>
                  <div>
                    <span className="font-bold text-slate-500">2. Decide:</span>{' '}
                    {s.decideDialChoice ? t.ruleTags[s.decideDialChoice] : '—'} ·{' '}
                    {getMistakeLabel(s.decideMistakeChoice)} ·{' '}
                    {getMoveLabel(s.decideMoveChoice)}
                  </div>
                  <div>
                    <span className="font-bold text-slate-500">3. Build:</span>{' '}
                    {s.buildRuleChoices.length > 0
                      ? s.buildRuleChoices.map(getRuleLabel).join(', ')
                      : '—'}{' '}
                    | <span className="font-bold">Risk:</span> {getRiskLabel(s.buildRiskChoice)}
                  </div>
                  <div>
                    <span className="font-bold text-slate-500">5. Exit:</span>{' '}
                    {ticket
                      ? `${exitLabel(0, ticket.answers[0])} · ${exitLabel(1, ticket.answers[1])} · ${exitLabel(2, ticket.answers[2])}`
                      : s.exitTicketSubmitted
                      ? 'Submitted ✓'
                      : 'Pending'}
                  </div>
                  {notes.length > 0 && (
                    <div className="rounded-lg bg-indigo-50 px-2 py-1 text-[11px] text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                      {notes.map(([st, n]) => (
                        <div key={st}>
                          <span className="font-bold uppercase">{st} note:</span> “{n?.text}”
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {detailStudent && (
        <StudentDetailModal
          room={room}
          student={detailStudent}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
