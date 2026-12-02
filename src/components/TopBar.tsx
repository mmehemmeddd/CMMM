import { Download, Moon, Sun, Wifi, WifiOff, RefreshCw, CheckCircle2, LogOut } from 'lucide-react';
import type { ConnectionStatus, SyncStatus } from '../hooks/useRoomConnection';
import { getTranslations } from '../i18n';

interface TopBarProps {
  roomCode?: string;
  connectionStatus?: ConnectionStatus;
  syncStatus?: SyncStatus;
  pendingCount?: number;
  isDark: boolean;
  onToggleDark: () => void;
  canInstall: boolean;
  onInstall: () => void;
  onLeave?: () => void;
  roleLabel?: string;
}

export function TopBar({
  roomCode,
  connectionStatus,
  syncStatus = 'idle',
  pendingCount = 0,
  isDark,
  onToggleDark,
  canInstall,
  onInstall,
  onLeave,
  roleLabel,
}: TopBarProps) {
  const t = getTranslations();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <img src="/icon.svg" alt="" className="h-9 w-9 shrink-0 rounded-xl shadow-sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                {t.app.name}
              </span>
              {roomCode && (
                <span className="rounded-lg bg-indigo-600 px-2 py-0.5 font-mono text-xs font-extrabold tracking-widest text-white">
                  {roomCode}
                </span>
              )}
              {roleLabel && (
                <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-600 sm:inline-block dark:bg-slate-800 dark:text-slate-300">
                  {roleLabel}
                </span>
              )}
            </div>
            <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.app.subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {connectionStatus && (
            <div
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-2.5 text-xs font-bold ${
                connectionStatus === 'connected'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : connectionStatus === 'reconnecting'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
              }`}
              title={connectionStatus}
            >
              {connectionStatus === 'connected' ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : connectionStatus === 'reconnecting' ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {connectionStatus === 'connected'
                  ? t.app.connected
                  : connectionStatus === 'reconnecting'
                  ? t.app.reconnecting
                  : t.app.offline}
              </span>
            </div>
          )}

          {canInstall && (
            <button
              type="button"
              onClick={onInstall}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white shadow-sm hover:bg-indigo-500 active:scale-95"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">{t.app.installButton}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? t.app.lightMode : t.app.darkMode}
            className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          {onLeave && (
            <button
              type="button"
              onClick={onLeave}
              aria-label="Leave room"
              title="Leave room"
              className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            >
              <LogOut className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {(connectionStatus === 'offline' || pendingCount > 0 || syncStatus === 'syncing' || syncStatus === 'just_synced') && (
        <div
          className={`border-t px-4 py-2 text-center text-xs font-bold ${
            syncStatus === 'just_synced' && connectionStatus === 'connected'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200'
              : syncStatus === 'syncing'
              ? 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-200'
              : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/70 dark:text-amber-200'
          }`}
          role="status"
          aria-live="polite"
        >
          {syncStatus === 'just_synced' && connectionStatus === 'connected' ? (
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              {t.app.syncedToast}
            </span>
          ) : syncStatus === 'syncing' ? (
            <span>{t.app.syncingBanner}</span>
          ) : (
            <span>
              {t.app.offlineBanner}
              {pendingCount > 0 ? ` (${pendingCount} queued)` : ''}
            </span>
          )}
        </div>
      )}
    </header>
  );
}
