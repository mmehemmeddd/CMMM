import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { RoomManager, sanitizeRoomForStudent } from './roomManager.js';

const PORT = Number(process.env.PORT ?? 3001);

export function createAppServer(persistPath?: string | null) {
  const app = express();
  app.use(express.json());

  const roomManager = new RoomManager(persistPath);
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  interface SocketMeta {
    roomCode: string;
    role: 'host' | 'student';
    studentId?: string;
    hostSecret?: string;
  }

  const socketsByRoom = new Map<string, Set<WebSocket>>();
  const metaBySocket = new WeakMap<WebSocket, SocketMeta>();

  function broadcastRoom(roomCode: string, reactionEvent?: unknown): void {
    const stored = roomManager.getRoom(roomCode);
    if (!stored) return;
    const peers = socketsByRoom.get(roomCode);
    if (!peers) return;

    const serverNow = Date.now();
    for (const ws of peers) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      const meta = metaBySocket.get(ws);
      const roomPayload =
        meta?.role === 'host'
          ? stored.state
          : sanitizeRoomForStudent(stored.state, meta?.studentId);
      ws.send(
        JSON.stringify({
          type: 'ROOM_STATE',
          room: roomPayload,
          serverNow,
          reactionEvent: reactionEvent ?? null,
        })
      );
    }
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, serverNow: Date.now() });
  });

  app.get('/api/active-room', (_req, res) => {
    const active = roomManager.getActiveRoom();
    res.json({
      active: Boolean(active),
      roomCode: active?.state.code ?? null,
      joinedCount: active ? Object.keys(active.state.students).length : 0,
      expectedStudents: active?.state.expectedStudents ?? 25,
    });
  });

  app.post('/api/join', (req, res) => {
    const { name, studentId, deviceToken } = req.body as {
      name?: string;
      studentId?: string;
      deviceToken?: string;
    };
    const result = roomManager.joinActiveStudent(name ?? '', studentId, deviceToken);
    if (!result.ok) {
      const status =
        result.error === 'NO_ACTIVE_ROOM' ? 404 : result.error === 'NAME_TAKEN' ? 409 : 400;
      res.status(status).json({ error: result.error });
      return;
    }
    broadcastRoom(result.state.code);
    res.json({
      room: sanitizeRoomForStudent(result.state, result.studentId),
      studentId: result.studentId,
      deviceToken: result.deviceToken,
      restored: result.restored,
      serverNow: Date.now(),
    });
  });

  app.post('/api/rooms', (_req, res) => {
    const { state, hostSecret } = roomManager.createRoom();
    res.status(201).json({
      room: state,
      hostSecret,
      serverNow: Date.now(),
    });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const stored = roomManager.getRoom(req.params.code);
    if (!stored) {
      res.status(404).json({ error: 'ROOM_NOT_FOUND' });
      return;
    }
    const hostSecret = req.header('x-host-secret');
    const studentId = req.header('x-student-id');
    const isHost = roomManager.verifyHost(stored.state.code, hostSecret);
    res.json({
      room: isHost ? stored.state : sanitizeRoomForStudent(stored.state, studentId),
      serverNow: Date.now(),
    });
  });

  app.post('/api/rooms/:code/join', (req, res) => {
    const { name, studentId, deviceToken } = req.body as {
      name?: string;
      studentId?: string;
      deviceToken?: string;
    };
    const result = roomManager.joinStudent(req.params.code, name ?? '', studentId, deviceToken);
    if (!result.ok) {
      const status =
        result.error === 'ROOM_NOT_FOUND' ? 404 : result.error === 'NAME_TAKEN' ? 409 : 400;
      res.status(status).json({ error: result.error });
      return;
    }
    broadcastRoom(result.state.code);
    res.json({
      room: sanitizeRoomForStudent(result.state, result.studentId),
      studentId: result.studentId,
      deviceToken: result.deviceToken,
      restored: result.restored,
      serverNow: Date.now(),
    });
  });

  app.post('/api/rooms/:code/action', (req, res) => {
    const code = req.params.code.toUpperCase();
    const { role, hostSecret, studentId, actionId, type, payload } = req.body as {
      role?: 'host' | 'student';
      hostSecret?: string;
      studentId?: string;
      actionId?: string;
      type?: string;
      payload?: Record<string, unknown>;
    };

    if (!type) {
      res.status(400).json({ error: 'MISSING_TYPE' });
      return;
    }

    const result =
      role === 'host'
        ? roomManager.handleTeacherAction(code, hostSecret ?? '', type, payload)
        : roomManager.handleStudentAction(code, studentId ?? '', actionId, type, payload);

    if (!result.ok) {
      const status = result.error === 'UNAUTHORIZED' ? 403 : result.error === 'ROOM_NOT_FOUND' ? 404 : 400;
      res.status(status).json({ error: result.error });
      return;
    }

    if (result.broadcastState) {
      broadcastRoom(code, result.reactionEvent);
    }

    const stored = roomManager.getRoom(code);
    res.json({
      ok: true,
      room: stored
        ? role === 'host'
          ? stored.state
          : sanitizeRoomForStudent(stored.state, studentId)
        : undefined,
      serverNow: Date.now(),
      reactionEvent: result.reactionEvent ?? null,
    });
  });

  // Serve built Vite PWA if present
  const distDir = path.join(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/ws')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const aliveSockets = new WeakSet<WebSocket>();

  const heartbeatInterval = setInterval(() => {
    for (const ws of wss.clients) {
      if (!aliveSockets.has(ws)) {
        ws.terminate();
        continue;
      }
      aliveSockets.delete(ws);
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    }
  }, 20_000);
  heartbeatInterval.unref?.();

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  wss.on('connection', (ws) => {
    aliveSockets.add(ws);
    ws.on('pong', () => {
      aliveSockets.add(ws);
    });
    ws.on('message', (raw) => {
      aliveSockets.add(ws);
      try {
        const msg = JSON.parse(raw.toString()) as {
          type: string;
          roomCode?: string;
          role?: 'host' | 'student';
          studentId?: string;
          hostSecret?: string;
          actionId?: string;
          actionType?: string;
          payload?: Record<string, unknown>;
        };

        if (msg.type === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG', serverNow: Date.now() }));
          return;
        }

        if (msg.type === 'SUBSCRIBE') {
          const roomCode = (msg.roomCode ?? '').trim().toUpperCase();
          const stored = roomManager.getRoom(roomCode);
          if (!stored) {
            ws.send(JSON.stringify({ type: 'ERROR', error: 'ROOM_NOT_FOUND' }));
            return;
          }

          const role = msg.role === 'host' ? 'host' : 'student';
          if (role === 'host' && !roomManager.verifyHost(roomCode, msg.hostSecret)) {
            ws.send(JSON.stringify({ type: 'ERROR', error: 'UNAUTHORIZED' }));
            return;
          }

          metaBySocket.set(ws, {
            roomCode,
            role,
            studentId: msg.studentId,
            hostSecret: msg.hostSecret,
          });

          if (!socketsByRoom.has(roomCode)) {
            socketsByRoom.set(roomCode, new Set());
          }
          socketsByRoom.get(roomCode)!.add(ws);

          if (role === 'student' && msg.studentId) {
            roomManager.setStudentConnected(roomCode, msg.studentId, true);
            broadcastRoom(roomCode);
          } else {
            ws.send(
              JSON.stringify({
                type: 'ROOM_STATE',
                room: role === 'host' ? stored.state : sanitizeRoomForStudent(stored.state, msg.studentId),
                serverNow: Date.now(),
              })
            );
          }
          return;
        }

        if (msg.type === 'ACTION') {
          const meta = metaBySocket.get(ws);
          if (!meta) {
            ws.send(JSON.stringify({ type: 'ERROR', error: 'NOT_SUBSCRIBED' }));
            return;
          }
          const result =
            meta.role === 'host'
              ? roomManager.handleTeacherAction(
                  meta.roomCode,
                  meta.hostSecret ?? '',
                  msg.actionType ?? '',
                  msg.payload
                )
              : roomManager.handleStudentAction(
                  meta.roomCode,
                  meta.studentId ?? '',
                  msg.actionId,
                  msg.actionType ?? '',
                  msg.payload
                );

          ws.send(
            JSON.stringify({
              type: 'ACTION_ACK',
              actionId: msg.actionId ?? null,
              ok: result.ok,
              error: result.error ?? null,
              serverNow: Date.now(),
            })
          );

          if (result.ok && result.broadcastState) {
            broadcastRoom(meta.roomCode, result.reactionEvent);
          }
        }
      } catch {
        ws.send(JSON.stringify({ type: 'ERROR', error: 'MALFORMED_MESSAGE' }));
      }
    });

    ws.on('close', () => {
      const meta = metaBySocket.get(ws);
      if (!meta) return;
      const peers = socketsByRoom.get(meta.roomCode);
      if (peers) {
        peers.delete(ws);
      }
      if (meta.role === 'student' && meta.studentId) {
        if (roomManager.setStudentConnected(meta.roomCode, meta.studentId, false)) {
          broadcastRoom(meta.roomCode);
        }
      }
    });
  });

  return { app, server, roomManager, wss };
}

const isDirectEntry =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectEntry) {
  const { server } = createAppServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Philosophy Lab server listening on http://0.0.0.0:${PORT}`);
  });
}
