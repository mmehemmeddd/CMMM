import { Sparkles, Users } from 'lucide-react';
import {
  PHILOSOPHY_ORDER,
  PHILOSOPHY_THEMES,
  getGroupMembers,
  getGroupNumber,
} from '../../../shared/logic';
import type { RoomState, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';

interface Stage0LobbyProps {
  room: RoomState;
  me: Student;
}

export function Stage0Lobby({ room, me }: Stage0LobbyProps) {
  const t = getTranslations();
  const allStudents = Object.values(room.students).sort((a, b) => a.joinedAt - b.joinedAt);

  const myGroupId = me.groupId;
  const myTheme = myGroupId ? PHILOSOPHY_THEMES[myGroupId] : null;
  const myPhil = myGroupId ? t.philosophies[myGroupId] : null;
  const myGroupNum = myGroupId ? getGroupNumber(myGroupId) : null;

  return (
    <div className="space-y-4">
      {/* Random Group Card */}
      {myGroupId && myTheme && myPhil && myGroupNum ? (
        <div
          className="animate-pop-reveal rounded-3xl border-2 p-6 text-white shadow-lg"
          style={{
            borderColor: myTheme.hex,
            background: `linear-gradient(135deg, ${myTheme.hex}, ${myTheme.hexDark})`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              {t.moveStage.youAreIn} {myGroupNum}
            </span>
            <span className="rounded-full bg-black/20 px-3 py-1 font-mono text-xs font-black">
              {allStudents.length} / {room.expectedStudents} {t.lobby.joinedCounterSuffix}
            </span>
          </div>

          <h2 className="mt-3 text-3xl font-black tracking-tight">
            Group {myGroupNum} · {myPhil.name}
          </h2>
          <p className="text-sm font-bold text-white/85">{myPhil.subtitle}</p>
          <p className="mt-3 rounded-2xl bg-black/20 p-3.5 text-sm font-medium leading-relaxed text-white">
            {myPhil.tagline}
          </p>
          <p className="mt-2.5 text-xs font-bold text-white/85">{t.lobby.sameNameTip}</p>
        </div>
      ) : (
        <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 p-6 text-white shadow-lg">
          <div className="text-2xl font-black">
            {allStudents.length} / {room.expectedStudents} {t.lobby.joinedCounterSuffix}
          </div>
          <p className="mt-2 text-sm font-medium text-indigo-100">{t.lobby.waitingSubtitle}</p>
        </div>
      )}

      {/* 5 Random Teams Live Roster */}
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

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PHILOSOPHY_ORDER.map((groupId) => {
            const members = getGroupMembers(room.students, groupId);
            const gTheme = PHILOSOPHY_THEMES[groupId];
            const gNum = getGroupNumber(groupId);
            return (
              <div
                key={groupId}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-extrabold">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: gTheme.hex }}
                    />
                    Group {gNum} · {t.philosophies[groupId].shortName}
                  </span>
                  <span className="text-xs font-bold text-slate-400">{members.length}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {members.map((s) => (
                    <span
                      key={s.id}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                        s.id === me.id
                          ? 'text-white shadow-sm'
                          : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
                      }`}
                      style={s.id === me.id ? { backgroundColor: gTheme.hex } : undefined}
                    >
                      {s.name}
                      {s.id === me.id ? ' (you)' : ''}
                    </span>
                  ))}
                  {members.length === 0 && <span className="text-xs text-slate-400">—</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
