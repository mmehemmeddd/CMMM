import { CheckCircle2, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { EntryVote, RoomState, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { triggerHaptic } from '../../utils/feedback';

interface Stage1EntryProps {
  room: RoomState;
  me: Student;
  onVote: (vote: EntryVote) => void;
}

export function Stage1Entry({ room, me, onVote }: Stage1EntryProps) {
  const t = getTranslations();
  const students = Object.values(room.students);
  const quietVotes = students.filter((s) => s.entryVote === 'quiet').length;
  const buzzingVotes = students.filter((s) => s.entryVote === 'buzzing').length;
  const total = quietVotes + buzzingVotes;
  const quietPct = total > 0 ? Math.round((quietVotes / total) * 100) : 50;
  const buzzingPct = total > 0 ? 100 - quietPct : 50;

  const handleVote = (vote: EntryVote) => {
    triggerHaptic(22);
    onVote(vote);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
          {t.entryTicket.question}
        </h2>
        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          {me.entryVote ? t.entryTicket.changeVote : t.stages.entry.prompt}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleVote('quiet')}
            className={`flex min-h-[112px] flex-col justify-between rounded-3xl border-2 p-4 text-left transition-all active:scale-98 ${
              me.entryVote === 'quiet'
                ? 'border-blue-600 bg-blue-600 text-white shadow-lg'
                : 'border-slate-200 bg-blue-50/60 text-slate-900 hover:border-blue-400 dark:border-slate-700 dark:bg-blue-950/30 dark:text-white'
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20">
                <VolumeX className="h-6 w-6" />
              </span>
              {me.entryVote === 'quiet' && <CheckCircle2 className="h-6 w-6" />}
            </div>
            <div className="mt-3">
              <div className="text-lg font-black">{t.entryTicket.quietTitle}</div>
              <div
                className={`mt-0.5 text-xs font-medium ${
                  me.entryVote === 'quiet' ? 'text-blue-100' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.entryTicket.quietDesc}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleVote('buzzing')}
            className={`flex min-h-[112px] flex-col justify-between rounded-3xl border-2 p-4 text-left transition-all active:scale-98 ${
              me.entryVote === 'buzzing'
                ? 'border-amber-500 bg-amber-500 text-white shadow-lg'
                : 'border-slate-200 bg-amber-50/70 text-slate-900 hover:border-amber-400 dark:border-slate-700 dark:bg-amber-950/30 dark:text-white'
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20">
                <Volume2 className="h-6 w-6" />
              </span>
              {me.entryVote === 'buzzing' && <CheckCircle2 className="h-6 w-6" />}
            </div>
            <div className="mt-3">
              <div className="text-lg font-black">{t.entryTicket.buzzingTitle}</div>
              <div
                className={`mt-0.5 text-xs font-medium ${
                  me.entryVote === 'buzzing' ? 'text-amber-50' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.entryTicket.buzzingDesc}
              </div>
            </div>
          </button>
        </div>

        {me.entryVote && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
            <Sparkles className="h-3.5 w-3.5" />
            {t.entryTicket.votedConfirm}
          </div>
        )}
      </div>

      {/* Live Class Pulse */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span>{t.entryTicket.liveResults}</span>
          <span>
            {total} {t.entryTicket.totalVotes}
          </span>
        </div>

        <div className="mt-3 flex h-8 w-full overflow-hidden rounded-2xl bg-slate-100 font-mono text-xs font-black text-white dark:bg-slate-800">
          <div
            className="flex items-center justify-start bg-blue-600 px-3 transition-all duration-500"
            style={{ width: `${quietPct}%` }}
          >
            {quietPct}%
          </div>
          <div
            className="flex items-center justify-end bg-amber-500 px-3 transition-all duration-500"
            style={{ width: `${buzzingPct}%` }}
          >
            {buzzingPct}%
          </div>
        </div>

        <div className="mt-2 flex justify-between text-xs font-bold">
          <span className="text-blue-600 dark:text-blue-400">
            {t.entryTicket.quietTitle} ({quietVotes})
          </span>
          <span className="text-amber-600 dark:text-amber-400">
            {t.entryTicket.buzzingTitle} ({buzzingVotes})
          </span>
        </div>
      </div>
    </div>
  );
}
