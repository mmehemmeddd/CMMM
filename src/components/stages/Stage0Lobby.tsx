import { Clock, Users } from 'lucide-react';
import type { RoomState, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';

interface Stage0LobbyProps {
  room: RoomState;
  me: Student;
}

export function Stage0Lobby({ room, me }: Stage0LobbyProps) {
  const t = getTranslations();
  const allStudents = Object.values(room.students).sort((a, b) => a.joinedAt - b.joinedAt);

  return (
    <div className="space-y-4">
      {/* Waiting Banner (Nobody sees a group yet!) */}
      <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 p-6 text-white shadow-lg">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
          <Clock className="h-3.5 w-3.5" />
          {t.lobby.waitingTitle}
        </div>

        <div className="mt-4 flex items-baseline gap-2">
          <span className="font-mono text-4xl font-black tabular-nums">{allStudents.length}</span>
          <span className="text-lg font-extrabold text-indigo-200">
            / {room.expectedStudents} {t.lobby.joinedCounterSuffix}
          </span>
        </div>

        <p className="mt-2 text-sm font-medium leading-relaxed text-indigo-100">
          {t.lobby.waitingSubtitle}
        </p>
        <p className="mt-3 rounded-2xl bg-black/20 px-3.5 py-2.5 text-xs font-semibold text-indigo-100">
          {t.lobby.sameNameTip}
        </p>
      </div>

      {/* Live Names List Only (No Groups Shown Yet) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              {t.lobby.studentsJoined}
            </h3>
          </div>
          <span className="rounded-full bg-indigo-100 px-3 py-1 font-mono text-xs font-extrabold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
            {allStudents.length} / {room.expectedStudents}
          </span>
        </div>

        {allStudents.length === 0 ? (
          <p className="mt-4 text-center text-sm font-medium text-slate-400">
            {t.lobby.noStudentsYet}
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {allStudents.map((s) => (
              <span
                key={s.id}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold ${
                  s.id === me.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    s.connected ? 'bg-emerald-400' : 'bg-slate-400'
                  }`}
                />
                {s.name}
                {s.id === me.id ? ' (you)' : ''}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
