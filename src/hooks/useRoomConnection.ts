import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientActionEnvelope, ReactionEvent, RoomState } from '../../shared/types';

export type ConnectionStatus = 'connected' | 'reconnecting' | 'offline';
export type SyncStatus = 'idle' | 'pending' | 'syncing' | 'just_synced';

interface UseRoomConnectionOptions {
  roomCode: string;
  role: 'host' | 'student';
  studentId?: string;
  hostSecret?: string;
  initialRoom?: RoomState | null;
  onReaction?: (event: ReactionEvent) => void;
}

const QUEUE_KEY_PREFIX = 'philab_queue_';
const ROOM_CACHE_PREFIX = 'philab_room_';

function loadQueue(roomCode: string): ClientActionEnvelope[] {
  try {
    const raw = localStorage.getItem(`${QUEUE_KEY_PREFIX}${roomCode}`);
    return raw ? (JSON.parse(raw) as ClientActionEnvelope[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(roomCode: string, queue: ClientActionEnvelope[]): void {
  try {
    localStorage.setItem(`${QUEUE_KEY_PREFIX}${roomCode}`, JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors
  }
}

function loadCachedRoom(roomCode: string): RoomState | null {
  try {
    const raw = localStorage.getItem(`${ROOM_CACHE_PREFIX}${roomCode}`);
    return raw ? (JSON.parse(raw) as RoomState) : null;
  } catch {
    return null;
  }
}

function saveCachedRoom(roomCode: string, room: RoomState): void {
  try {
    localStorage.setItem(`${ROOM_CACHE_PREFIX}${roomCode}`, JSON.stringify(room));
  } catch {
    // Ignore storage quota errors
  }
}

export function useRoomConnection({
  roomCode,
  role,
  studentId,
  hostSecret,
  initialRoom = null,
  onReaction,
}: UseRoomConnectionOptions) {
  const [room, setRoom] = useState<RoomState | null>(
    () => initialRoom ?? loadCachedRoom(roomCode)
  );
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(0);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting'
  );
  const [queue, setQueue] = useState<ClientActionEnvelope[]>(() => loadQueue(roomCode));
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    () => (loadQueue(roomCode).length > 0 ? 'pending' : 'idle')
  );
  const [lastError, setLastError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const queueRef = useRef<ClientActionEnvelope[]>(queue);
  const onReactionRef = useRef(onReaction);
  onReactionRef.current = onReaction;

  const updateQueue = useCallback(
    (updater: (prev: ClientActionEnvelope[]) => ClientActionEnvelope[]) => {
      setQueue((prev) => {
        const next = updater(prev);
        queueRef.current = next;
        saveQueue(roomCode, next);
        return next;
      });
    },
    [roomCode]
  );

  const flushQueue = useCallback(async () => {
    const currentQueue = queueRef.current;
    if (currentQueue.length === 0) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    setSyncStatus('syncing');
    const remaining: ClientActionEnvelope[] = [];

    for (let i = 0; i < currentQueue.length; i++) {
      const item = currentQueue[i];
      try {
        const res = await fetch(`/api/rooms/${roomCode}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role,
            hostSecret,
            studentId,
            actionId: item.actionId,
            type: item.type,
            payload: item.payload,
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          // Drop permanently invalid/expired actions like QUICKFIRE_EXPIRED or REACTION_THROTTLED
          if (res.status >= 400 && res.status < 500 && data.error !== 'STAGE_LOCKED') {
            continue;
          }
          remaining.push(item);
        } else {
          const data = (await res.json()) as { room?: RoomState; serverNow?: number };
          if (data.room) {
            setRoom(data.room);
            saveCachedRoom(roomCode, data.room);
          }
          if (typeof data.serverNow === 'number') {
            setClockOffsetMs(data.serverNow - Date.now());
          }
        }
      } catch {
        remaining.push(...currentQueue.slice(i));
        break;
      }
    }

    updateQueue(() => remaining);
    if (remaining.length === 0) {
      setSyncStatus('just_synced');
      window.setTimeout(() => setSyncStatus('idle'), 2500);
    } else {
      setSyncStatus('pending');
    }
  }, [roomCode, role, hostSecret, studentId, updateQueue]);

  useEffect(() => {
    let disposed = false;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (disposed) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setConnectionStatus('offline');
        return;
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) return;
        attempt = 0;
        setConnectionStatus('connected');
        setLastError(null);
        ws.send(
          JSON.stringify({
            type: 'SUBSCRIBE',
            roomCode,
            role,
            studentId,
            hostSecret,
          })
        );
        void flushQueue();
        pingTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'PING' }));
          }
        }, 12_000);
      };

      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string;
            room?: RoomState;
            serverNow?: number;
            reactionEvent?: ReactionEvent | null;
            actionId?: string | null;
            ok?: boolean;
            error?: string | null;
          };

          if (typeof msg.serverNow === 'number') {
            setClockOffsetMs(msg.serverNow - Date.now());
          }

          if (msg.type === 'ROOM_STATE' && msg.room) {
            setRoom(msg.room);
            saveCachedRoom(roomCode, msg.room);
          } else if (msg.type === 'ACTION_ACK' && msg.actionId) {
            updateQueue((prev) => prev.filter((item) => item.actionId !== msg.actionId));
          } else if (msg.type === 'ERROR' && msg.error) {
            setLastError(msg.error);
          }

          if (msg.reactionEvent && onReactionRef.current) {
            onReactionRef.current(msg.reactionEvent);
          }
        } catch {
          // Ignore malformed ws message
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        if (pingTimer) window.clearInterval(pingTimer);
        setConnectionStatus(
          typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting'
        );
        const jitter = Math.round(Math.random() * 700);
        const delay = Math.min(8000, 700 * Math.pow(1.5, attempt)) + jitter;
        attempt += 1;
        reconnectTimer = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    const handleOnline = () => {
      setConnectionStatus('reconnecting');
      connect();
      void flushQueue();
    };

    const handleOffline = () => {
      setConnectionStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    connect();

    // HTTP polling fallback whenever WebSocket is unavailable (e.g. strict campus Wi-Fi)
    const fallbackPollTimer = window.setInterval(async () => {
      if (disposed) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;
      try {
        const headers: Record<string, string> = {};
        if (role === 'host' && hostSecret) headers['x-host-secret'] = hostSecret;
        if (role === 'student' && studentId) headers['x-student-id'] = studentId;
        const res = await fetch(`/api/rooms/${roomCode}`, { headers });
        if (res.status === 404) {
          setLastError('ROOM_NOT_FOUND');
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as { room?: RoomState; serverNow?: number };
        setConnectionStatus('connected');
        setLastError(null);
        if (data.room) {
          setRoom(data.room);
          saveCachedRoom(roomCode, data.room);
        }
        if (typeof data.serverNow === 'number') {
          setClockOffsetMs(data.serverNow - Date.now());
        }
      } catch {
        // Ignore poll failure
      }
    }, 2500);

    return () => {
      disposed = true;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (pingTimer) window.clearInterval(pingTimer);
      window.clearInterval(fallbackPollTimer);
      wsRef.current?.close();
    };
  }, [roomCode, role, studentId, hostSecret, flushQueue, updateQueue]);

  const sendAction = useCallback(
    async (actionType: string, payload: Record<string, unknown> = {}) => {
      const actionId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const envelope: ClientActionEnvelope = {
        actionId,
        type: actionType,
        payload,
        clientTimestamp: Date.now(),
      };

      const ws = wsRef.current;
      const online = typeof navigator === 'undefined' || navigator.onLine;

      if (online && ws && ws.readyState === WebSocket.OPEN) {
        updateQueue((prev) => [...prev, envelope]);
        ws.send(
          JSON.stringify({
            type: 'ACTION',
            actionId,
            actionType,
            payload,
          })
        );
        return { queuedOffline: false };
      }

      if (online) {
        try {
          const res = await fetch(`/api/rooms/${roomCode}/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              role,
              hostSecret,
              studentId,
              actionId,
              type: actionType,
              payload,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as { room?: RoomState; serverNow?: number };
            if (data.room) {
              setRoom(data.room);
              saveCachedRoom(roomCode, data.room);
            }
            if (typeof data.serverNow === 'number') {
              setClockOffsetMs(data.serverNow - Date.now());
            }
            return { queuedOffline: false };
          }
        } catch {
          // Fall through to offline queue
        }
      }

      updateQueue((prev) => [...prev, envelope]);
      setSyncStatus('pending');
      return { queuedOffline: true };
    },
    [roomCode, role, hostSecret, studentId, updateQueue]
  );

  return {
    room,
    clockOffsetMs,
    connectionStatus,
    syncStatus,
    pendingCount: queue.length,
    lastError,
    sendAction,
    flushQueue,
  };
}
