import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, MapPin, Sparkles, Users } from 'lucide-react';
import {
  PHILOSOPHY_THEMES,
  getGroupMembers,
  getGroupNumber,
  isGroupReady,
} from '../../../shared/logic';
import type { RoomState, Student } from '../../../shared/types';
import { getTranslations } from '../../i18n';
import { celebrateMilestone, triggerHaptic } from '../../utils/feedback';
import { CircularTimer } from '../CircularTimer';

interface Stage0_5MoveProps {
  room: RoomState;
  me: Student;
  clockOffsetMs: number;
  onConfirmArrived: () => void;
}

export function Stage0_5Move({
  room,
  me,
  clockOffsetMs,
  onConfirmArrived,
}: Stage0_5MoveProps) {
  const t = getTranslations();
  const groupId = me.groupId ?? 'essentialism';
  const theme = PHILOSOPHY_THEMES[groupId];
  const groupNum = getGroupNumber(groupId);
  const phil = t.philosophies[groupId];
  const members = getGroupMembers(room.students, groupId);
  const groupReady = isGroupReady(room.students, groupId);

  const [showFullReveal, setShowFullReveal] = useState(true);
  const lastRevealRef = useRef<number | null>(room.revealTriggeredAt);
  const celebratedReadyRef = useRef(false);

  useEffect(() => {
    celebrateMilestone([theme.hex, '#ffffff']);
  }, [theme.hex]);

  useEffect(() => {
    if (room.revealTriggeredAt && room.revealTriggeredAt !== lastRevealRef.current) {
      lastRevealRef.current = room.revealTriggeredAt;
      setShowFullReveal(true);
      celebrateMilestone([theme.hex, '#ffffff']);
    }
  }, [room.revealTriggeredAt, theme.hex]);

  useEffect(() => {
    if (groupReady && !celebratedReadyRef.current) {
      celebratedReadyRef.current = true;
      celebrateMilestone([theme.hex, '#10B981']);
    }
  }, [groupReady, theme.hex]);

  return (
    <div className="space-y-4">
      {/* Full-Screen Group Reveal Overlay */}
      {showFullReveal && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-between p-6 text-center text-white"
          style={{
            background: `linear-gradient(155deg, ${theme.hex}, ${theme.hexDark})`,
          }}
        >
          <div className="flex w-full max-w-md items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              {t.moveStage.findYourGroup}
            </span>
            <CircularTimer
              timer={room.timer}
              clockOffsetMs={clockOffsetMs}
              accentHex="#ffffff"
              size="sm"
            />
          </div>

          <div className="animate-pop-reveal my-auto max-w-md space-y-4">
            <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-white/20 text-6xl font-black shadow-xl ring-4 ring-white/40">
              {groupNum}
            </div>
            <h2 className="text-3xl font-black tracking-tight">
              {t.moveStage.youAreIn} {groupNum} · {phil.name}
            </h2>
            <p className="rounded-2xl bg-black/20 p-4 text-base font-bold text-white/95">
              {t.moveStage.moveInstructionPrefix} {groupNum}.
            </p>
          </div>

          <div className="w-full max-w-md space-y-2.5">
            {!me.arrivedInGroup && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic([25, 40]);
                  onConfirmArrived();
                  setShowFullReveal(false);
                }}
                className="min-h-[56px] w-full rounded-2xl bg-white px-6 text-lg font-black text-slate-900 shadow-xl active:scale-95"
              >
                {t.moveStage.imHereButton}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFullReveal(false)}
              className="min-h-[48px] w-full rounded-2xl bg-white/20 px-5 text-sm font-extrabold text-white hover:bg-white/30"
            >
              See Teammates ({members.filter((m) => m.arrivedInGroup).length}/{members.length} here)
            </button>
          </div>
        </div>
      )}

      {/* Move Card */}
      <div
        className="rounded-3xl border-2 p-5 text-white shadow-lg"
        style={{
          borderColor: theme.hex,
          background: `linear-gradient(135deg, ${theme.hex}, ${theme.hexDark})`,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase">
            <MapPin className="h-3.5 w-3.5" />
            {t.moveStage.groupBadgePrefix} {groupNum}
          </span>
          <button
            type="button"
            onClick={() => setShowFullReveal(true)}
            className="min-h-[40px] rounded-xl bg-white/20 px-3 text-xs font-bold text-white hover:bg-white/30"
          >
            {t.moveStage.reopenReveal}
          </button>
        </div>

        <h2 className="mt-3 text-2xl font-black">
          {t.moveStage.youAreIn} {groupNum} · {phil.name}
        </h2>
        <p className="mt-1 text-sm font-bold text-white/90">
          {t.moveStage.moveInstructionPrefix} {groupNum}.
        </p>

        <div className="mt-4">
          {me.arrivedInGroup ? (
            <div className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-base font-black text-white shadow">
              <CheckCircle2 className="h-5 w-5" />
              {groupReady ? t.moveStage.groupReadyBanner : t.moveStage.confirmedHere}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                triggerHaptic([25, 40]);
                onConfirmArrived();
              }}
              className="min-h-[56px] w-full rounded-2xl bg-white px-5 text-lg font-black text-slate-900 shadow-lg active:scale-95"
            >
              {t.moveStage.imHereButton}
            </button>
          )}
        </div>
      </div>

      {/* Teammates Arrival Checklist */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5" style={{ color: theme.hex }} />
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Group {groupNum} Teammates
            </h3>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-black ${
              groupReady
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
            }`}
          >
            {members.filter((m) => m.arrivedInGroup).length}/{members.length} here
          </span>
        </div>

        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          {groupReady ? t.moveStage.groupReadyBanner : t.moveStage.waitingTeammates}
        </p>

        <div className="mt-3 space-y-2">
          {members.map((m) => (
            <div
              key={m.id}
              className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold ${
                m.arrivedInGroup
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100'
                  : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <span>
                {m.name}
                {m.id === me.id ? ' (you)' : ''}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                  m.arrivedInGroup
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {m.arrivedInGroup ? t.moveStage.arrivedLabel : t.moveStage.notHereLabel}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
