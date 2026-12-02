import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Presentation, Sparkles, UserPlus } from 'lucide-react';
import { PHILOSOPHY_ORDER, PHILOSOPHY_THEMES } from '../shared/logic';
import type { ReactionEvent, RoomState } from '../shared/types';
import { StudentView } from './components/StudentView';
import { TeacherDashboard } from './components/TeacherDashboard';
import { TopBar } from './components/TopBar';
import { useRoomConnection } from './hooks/useRoomConnection';
import { getTranslations } from './i18n';

interface StoredSession {
  role: 'host' | 'student';
  roomCode: string;
  hostSecret?: string;
  studentId?: string;
  deviceToken?: string;
  name?: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const SESSION_KEY = 'philab_session_v1';
const TOKENS_KEY = 'philab_device_tokens_v1';
const THEME_KEY = 'philab_theme_v1';

function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

function saveSession(session: StoredSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

function loadDeviceToken(roomCode: string, name: string): { studentId?: string; deviceToken?: string } {
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    if (!raw) return {};
    const map = JSON.parse(raw) as Record<string, { studentId: string; deviceToken: string }>;
    return map[`${roomCode.toUpperCase()}:${name.trim().toLowerCase()}`] ?? {};
  } catch {
    return {};
  }
}

function saveDeviceToken(roomCode: string, name: string, studentId: string, deviceToken: string): void {
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    const map = raw
      ? (JSON.parse(raw) as Record<string, { studentId: string; deviceToken: string }>)
      : {};
    map[`${roomCode.toUpperCase()}:${name.trim().toLowerCase()}`] = { studentId, deviceToken };
    localStorage.setItem(TOKENS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

function extractJoinCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  const pathMatch = window.location.pathname.match(/^\/join\/([A-Za-z]{4})\/?$/);
  if (pathMatch) {
    return pathMatch[1].toUpperCase();
  }
  const params = new URLSearchParams(window.location.search);
  return (params.get('join') ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
}

function ActiveSessionView({
  session,
  initialRoom,
  showInitialReveal,
  onClearInitialReveal,
  isDark,
  onToggleDark,
  canInstall,
  onInstall,
  onLeave,
  onReplaceSession,
}: {
  session: StoredSession;
  initialRoom: RoomState | null;
  showInitialReveal: boolean;
  onClearInitialReveal: () => void;
  isDark: boolean;
  onToggleDark: () => void;
  canInstall: boolean;
  onInstall: () => void;
  onLeave: () => void;
  onReplaceSession: (next: StoredSession, nextRoom: RoomState) => void;
}) {
  const t = getTranslations();
  const [reactions, setReactions] = useState<ReactionEvent[]>([]);

  const handleReaction = useCallback((ev: ReactionEvent) => {
    setReactions((prev) => [...prev.slice(-14), ev]);
    window.setTimeout(() => {
      setReactions((prev) => prev.filter((item) => item.id !== ev.id));
    }, 2300);
  }, []);

  const {
    room,
    clockOffsetMs,
    connectionStatus,
    syncStatus,
    pendingCount,
    lastError,
    sendAction,
  } = useRoomConnection({
    roomCode: session.roomCode,
    role: session.role,
    studentId: session.studentId,
    hostSecret: session.hostSecret,
    initialRoom,
    onReaction: handleReaction,
  });

  const handleCreateNewRoom = async () => {
    const res = await fetch('/api/rooms', { method: 'POST' });
    if (!res.ok) return;
    const data = (await res.json()) as { room: RoomState; hostSecret: string };
    onReplaceSession(
      {
        role: 'host',
        roomCode: data.room.code,
        hostSecret: data.hostSecret,
      },
      data.room
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopBar
        roomCode={session.roomCode}
        connectionStatus={connectionStatus}
        syncStatus={syncStatus}
        pendingCount={pendingCount}
        isDark={isDark}
        onToggleDark={onToggleDark}
        canInstall={canInstall}
        onInstall={onInstall}
        onLeave={onLeave}
        roleLabel={session.role === 'host' ? 'Teacher' : session.name}
      />

      {lastError === 'ROOM_NOT_FOUND' ? (
        <div className="mx-auto mt-10 max-w-md rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-sm dark:border-rose-900 dark:bg-slate-900">
          <p className="text-base font-black text-rose-600">{t.landing.errorRoomNotFound}</p>
          <button
            type="button"
            onClick={onLeave}
            className="mt-4 min-h-[48px] w-full rounded-2xl bg-indigo-600 px-4 text-sm font-extrabold text-white"
          >
            Back to Home
          </button>
        </div>
      ) : !room ? (
        <div className="mx-auto mt-12 max-w-md px-4 text-center text-sm font-bold text-slate-500">
          Loading room {session.roomCode}…
        </div>
      ) : session.role === 'host' ? (
        <TeacherDashboard
          room={room}
          clockOffsetMs={clockOffsetMs}
          reactions={reactions}
          onAction={sendAction}
          onCreateNewRoom={handleCreateNewRoom}
        />
      ) : (
        <StudentView
          room={room}
          studentId={session.studentId ?? ''}
          clockOffsetMs={clockOffsetMs}
          reactions={reactions}
          showInitialReveal={showInitialReveal}
          onClearInitialReveal={onClearInitialReveal}
          onAction={sendAction}
        />
      )}
    </div>
  );
}

export function App() {
  const t = getTranslations();

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // Ignore
    }
    return typeof window !== 'undefined'
      ? window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
      : false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  // PWA install prompt capture
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const triggerInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  const [initialJoinCode] = useState<string>(() => extractJoinCodeFromUrl());

  const [session, setSession] = useState<StoredSession | null>(() => {
    const saved = loadSession();
    if (initialJoinCode && saved && saved.roomCode !== initialJoinCode) {
      return null;
    }
    return saved;
  });
  const [initialRoom, setInitialRoom] = useState<RoomState | null>(null);
  const [showInitialReveal, setShowInitialReveal] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [activeInfo, setActiveInfo] = useState<{
    active: boolean;
    roomCode: string | null;
    joinedCount: number;
    expectedStudents: number;
  } | null>(null);

  // Poll active room availability while on landing screen
  useEffect(() => {
    if (session) return;
    let cancelled = false;
    const checkActive = async () => {
      try {
        const res = await fetch('/api/active-room');
        if (!res.ok) return;
        const data = (await res.json()) as {
          active: boolean;
          roomCode: string | null;
          joinedCount: number;
          expectedStudents: number;
        };
        if (!cancelled) setActiveInfo(data);
      } catch {
        // Ignore offline/network check failure
      }
    };
    void checkActive();
    const id = window.setInterval(checkActive, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [session]);

  const handleStudentJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = displayName.trim();
    if (!name) {
      setErrorMsg(t.landing.errorMissingName);
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    try {
      const targetCode = initialJoinCode || activeInfo?.roomCode || '';
      const storedToken = targetCode ? loadDeviceToken(targetCode, name) : {};
      const targetEndpoint = initialJoinCode
        ? `/api/rooms/${initialJoinCode}/join`
        : '/api/join';

      const res = await fetch(targetEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          studentId: storedToken.studentId,
          deviceToken: storedToken.deviceToken,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (data.error === 'NAME_TAKEN') {
          setErrorMsg(t.landing.errorNameTaken);
        } else if (data.error === 'NO_ACTIVE_ROOM') {
          setErrorMsg(t.landing.noLiveClassRightNow);
        } else {
          setErrorMsg(t.landing.errorRoomNotFound);
        }
        return;
      }

      const data = (await res.json()) as {
        room: RoomState;
        studentId: string;
        deviceToken: string;
        restored?: boolean;
      };
      saveDeviceToken(data.room.code, name, data.studentId, data.deviceToken);
      const nextSession: StoredSession = {
        role: 'student',
        roomCode: data.room.code,
        studentId: data.studentId,
        deviceToken: data.deviceToken,
        name,
      };
      saveSession(nextSession);
      setInitialRoom(data.room);
      setShowInitialReveal(true);
      setSession(nextSession);
      if (window.location.pathname !== '/' || window.location.search) {
        window.history.replaceState({}, '', '/');
      }
    } catch {
      setErrorMsg(t.landing.errorNetwork);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateRoom = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/rooms', { method: 'POST' });
      if (!res.ok) {
        setErrorMsg(t.landing.errorNetwork);
        return;
      }
      const data = (await res.json()) as { room: RoomState; hostSecret: string };
      const nextSession: StoredSession = {
        role: 'host',
        roomCode: data.room.code,
        hostSecret: data.hostSecret,
      };
      saveSession(nextSession);
      setInitialRoom(data.room);
      setSession(nextSession);
    } catch {
      setErrorMsg(t.landing.errorNetwork);
    } finally {
      setBusy(false);
    }
  };

  if (session) {
    return (
      <ActiveSessionView
        key={`${session.role}-${session.roomCode}-${session.studentId ?? 'host'}`}
        session={session}
        initialRoom={initialRoom}
        showInitialReveal={showInitialReveal}
        onClearInitialReveal={() => setShowInitialReveal(false)}
        isDark={isDark}
        onToggleDark={() => setIsDark((d) => !d)}
        canInstall={Boolean(installEvent)}
        onInstall={triggerInstall}
        onLeave={() => {
          saveSession(null);
          setInitialRoom(null);
          setShowInitialReveal(false);
          setSession(null);
        }}
        onReplaceSession={(next, nextRoom) => {
          saveSession(next);
          setInitialRoom(nextRoom);
          setSession(next);
        }}
      />
    );
  }

  const hasLiveRoom = Boolean(initialJoinCode || activeInfo?.active);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopBar
        isDark={isDark}
        onToggleDark={() => setIsDark((d) => !d)}
        canInstall={Boolean(installEvent)}
        onInstall={triggerInstall}
      />

      <main className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-6">
        {/* Hero */}
        <div className="mb-6 rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            {PHILOSOPHY_ORDER.map((id) => (
              <span
                key={id}
                className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-extrabold backdrop-blur"
                style={{ borderLeft: `4px solid ${PHILOSOPHY_THEMES[id].hex}` }}
              >
                {t.philosophies[id].shortName}
              </span>
            ))}
          </div>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            {t.landing.headline}
          </h1>
          <p className="mt-2 max-w-2xl text-sm font-medium text-indigo-100 sm:text-base">
            {t.landing.tagline}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Student Join Card — ONE Field + ONE Button */}
          <form
            onSubmit={handleStudentJoin}
            className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                <UserPlus className="h-5 w-5" />
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  {t.landing.studentCardTitle}
                </h2>
              </div>
              <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.landing.studentCardDesc}
              </p>

              {/* Live status pill */}
              <div className="mt-3">
                {hasLiveRoom ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t.landing.liveRoomReady}{' '}
                    {activeInfo?.active
                      ? `(${activeInfo.joinedCount}/${activeInfo.expectedStudents})`
                      : ''}
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                    <Clock className="h-3.5 w-3.5" />
                    {t.landing.noLiveClassRightNow}
                  </div>
                )}
              </div>

              <div className="mt-4">
                <label
                  htmlFor="display-name"
                  className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  {t.landing.displayNameLabel}
                </label>
                <input
                  id="display-name"
                  type="text"
                  maxLength={32}
                  autoFocus
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t.landing.displayNamePlaceholder}
                  className="mt-1.5 min-h-[56px] w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-lg font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-5 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 text-base font-black text-white shadow-md hover:bg-indigo-500 active:scale-[0.98] disabled:opacity-50"
            >
              <Sparkles className="h-5 w-5" />
              {t.landing.joinButton}
            </button>
          </form>

          {/* Teacher Host Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <Presentation className="h-5 w-5" />
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  {t.landing.teacherCardTitle}
                </h2>
              </div>
              <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.landing.teacherCardDesc}
              </p>

              <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs font-medium leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                <p>{t.app.attribution}</p>
                <p className="mt-2 font-bold text-amber-700 dark:text-amber-300">
                  {t.app.interpretationNotice}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleCreateRoom}
              className="mt-5 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-base font-black text-white shadow-md hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-50"
            >
              <Presentation className="h-5 w-5" />
              {t.landing.createRoomButton}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
