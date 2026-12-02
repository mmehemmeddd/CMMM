import { describe, expect, it } from 'vitest';
import {
  PHILOSOPHY_ORDER,
  calculateQuickFirePoints,
  computeRemainingMs,
  getGroupProgress,
  getGroupWriterId,
} from '../shared/logic.js';
import { RoomManager, sanitizeRoomForStudent } from '../server/roomManager.js';
import { createAppServer } from '../server/index.js';
import { en } from '../src/i18n/en.js';

describe('Philosophy Lab RoomManager & Logic', () => {
  it('immediately balances 25 students across 5 groups, enforces unique names, and restores by deviceToken', () => {
    const manager = new RoomManager(null);
    const { state } = manager.createRoom(1_000);
    expect(state.code).toMatch(/^[A-Z]{4}$/);

    const tokens: Array<{ name: string; studentId: string; deviceToken: string }> = [];
    for (let i = 1; i <= 25; i++) {
      const res = manager.joinActiveStudent(`Student ${i}`, undefined, undefined, 1_000 + i);
      expect(res.ok).toBe(true);
      if (res.ok) {
        tokens.push({ name: `Student ${i}`, studentId: res.studentId, deviceToken: res.deviceToken });
      }
    }

    const counts = Object.fromEntries(PHILOSOPHY_ORDER.map((id) => [id, 0]));
    for (const s of Object.values(state.students)) {
      counts[s.groupId] += 1;
    }
    for (const id of PHILOSOPHY_ORDER) {
      expect(counts[id]).toBe(5);
    }

    // Another device trying a taken name gets NAME_TAKEN
    const dup = manager.joinActiveStudent('student 1', undefined, 'wrong-token', 5_000);
    expect(dup.ok).toBe(false);
    if (!dup.ok) {
      expect(dup.error).toBe('NAME_TAKEN');
    }

    // Same device reopening with matching deviceToken restores exact group & studentId
    const first = tokens[0];
    const originalGroup = state.students[first.studentId].groupId;
    const restored = manager.joinActiveStudent('student 1', undefined, first.deviceToken, 6_000);
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.restored).toBe(true);
      expect(restored.studentId).toBe(first.studentId);
      expect(state.students[restored.studentId].groupId).toBe(originalGroup);
    }
  });

  it('allows students to work on any step without teacher unlocking and tracks group progress', () => {
    const manager = new RoomManager(null);
    const { state } = manager.createRoom(1_000);
    const joined = manager.joinActiveStudent('Leyla');
    if (!joined.ok) throw new Error('Join failed');

    // Can read cards, update Decide, Build, Share, and Exit freely without teacher unlock
    expect(
      manager.handleStudentAction(state.code, joined.studentId, 'c1', 'STUDENT_CARDS_PROGRESS', {
        count: 3,
      }).ok
    ).toBe(true);
    expect(
      manager.handleStudentAction(state.code, joined.studentId, 'd1', 'GROUP_UPDATE_DECIDE', {
        scenarioResponse: 'Wait 5 seconds and ask pairs to think.',
      }).ok
    ).toBe(true);
    expect(
      manager.handleStudentAction(state.code, joined.studentId, 'b1', 'GROUP_UPDATE_BUILD', {
        rules: [
          { id: 'r1', text: 'R1', tag: 'we_set_together' },
          { id: 'r2', text: 'R2', tag: 'we_set_together' },
          { id: 'r3', text: 'R3', tag: 'we_set_together' },
        ],
        risk: 'Pacing can slow down',
      }).ok
    ).toBe(true);

    const prog = getGroupProgress(state, state.students[joined.studentId].groupId);
    expect(prog.completedSteps).toBe(3);
    expect(prog.percent).toBe(60);
  });

  it('rotates Writer per step, protects private ideas, and auto-skips offline Writers after 30s', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(1_000);

    const s1 = manager.joinStudent(state.code, 'Nigar', undefined, undefined, 1_001);
    const s2 = manager.joinStudent(state.code, 'Tural', undefined, undefined, 1_002);
    if (!s1.ok || !s2.ok) throw new Error('Join failed');

    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_MOVE_STUDENT', {
      studentId: s1.studentId,
      groupId: 'essentialism',
    });
    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_MOVE_STUDENT', {
      studentId: s2.studentId,
      groupId: 'essentialism',
    });

    const decideWriter = getGroupWriterId(state, 'essentialism', 'decide', 2_000);
    const buildWriter = getGroupWriterId(state, 'essentialism', 'build', 2_000);
    expect(decideWriter).not.toBe(buildWriter);

    const teammate = buildWriter === s1.studentId ? s2.studentId : s1.studentId;

    // Private idea hidden from teammate until shared
    manager.handleStudentAction(state.code, teammate, 'idea-priv', 'STUDENT_SAVE_IDEA', {
      stageId: 'build',
      text: 'Private draft rule',
      shared: false,
    });
    expect(Object.keys(sanitizeRoomForStudent(state, buildWriter!).ideas)).toHaveLength(0);
    expect(Object.keys(sanitizeRoomForStudent(state, teammate).ideas)).toHaveLength(1);

    // Non-writer blocked from editing directly while writer is online
    const blockedEdit = manager.handleStudentAction(state.code, teammate, 'edit-1', 'GROUP_UPDATE_BUILD', {
      risk: 'Should be blocked',
    });
    expect(blockedEdit.ok).toBe(false);
    expect(blockedEdit.error).toBe('NOT_WRITER');

    // Writer goes offline at 10_000 -> before 30s (at 25_000) still writer; after 30s (at 41_000) auto-skips to online teammate
    manager.setStudentConnected(state.code, buildWriter!, false, 10_000);
    expect(getGroupWriterId(state, 'essentialism', 'build', 25_000)).toBe(buildWriter);
    expect(getGroupWriterId(state, 'essentialism', 'build', 41_000)).toBe(teammate);

    // Online teammate can now edit seamlessly at 41_000 without being blocked
    const autoPromotedEdit = manager.handleStudentAction(
      state.code,
      teammate,
      'edit-2',
      'GROUP_UPDATE_BUILD',
      { risk: 'Auto-skipped offline writer cleanly' },
      41_000
    );
    expect(autoPromotedEdit.ok).toBe(true);
    expect(state.groups.essentialism.risk).toBe('Auto-skipped offline writer cleanly');
  });

  it('re-balances groups so sizes differ by at most 1', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(1_000);

    const ids: string[] = [];
    for (let i = 1; i <= 10; i++) {
      const r = manager.joinActiveStudent(`P${i}`, undefined, undefined, 1_000 + i);
      if (r.ok) ids.push(r.studentId);
    }

    // Move all 10 into essentialism manually
    for (const id of ids) {
      manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_MOVE_STUDENT', {
        studentId: id,
        groupId: 'essentialism',
      });
    }

    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_REBALANCE_GROUPS');
    const counts = Object.fromEntries(PHILOSOPHY_ORDER.map((id) => [id, 0]));
    for (const s of Object.values(state.students)) {
      counts[s.groupId] += 1;
    }
    for (const id of PHILOSOPHY_ORDER) {
      expect(counts[id]).toBe(2);
    }
  });

  it('starts 10-minute session on Start Group Work even with incomplete groups and marks late joiners', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(10_000);
    expect(state.started).toBe(false);

    // Incomplete class (only 3 students joined)
    const early = manager.joinActiveStudent('Early', undefined, undefined, 11_000);
    manager.joinActiveStudent('Early2', undefined, undefined, 12_000);
    manager.joinActiveStudent('Early3', undefined, undefined, 13_000);
    if (!early.ok) throw new Error('Join failed');
    expect(state.students[early.studentId].joinedLate).toBe(false);

    // Teacher clicks Start Group Work -> 10-min (600_000ms) server-synced timer starts immediately
    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_START_SESSION', {}, 20_000);
    expect(state.started).toBe(true);
    expect(state.stage).toBe('read');
    expect(state.timer.durationMs).toBe(600_000);
    expect(state.timer.status).toBe('running');
    expect(computeRemainingMs(state.timer, 50_000)).toBe(570_000);

    // Late joiner after start gets joinedLate = true and is placed in smallest group
    const late = manager.joinActiveStudent('LateStudent', undefined, undefined, 55_000);
    if (!late.ok) throw new Error('Late join failed');
    expect(state.students[late.studentId].joinedLate).toBe(true);

    // Pause, +1 min, and End Session
    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_SET_PAUSED', { paused: true }, 60_000);
    expect(state.sessionPaused).toBe(true);
    expect(computeRemainingMs(state.timer, 99_000)).toBe(560_000);

    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_TIMER_CONTROL', { command: 'add_minute' }, 99_000);
    expect(computeRemainingMs(state.timer, 99_000)).toBe(620_000);

    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_END_SESSION', {}, 100_000);
    expect(state.sessionEnded).toBe(true);
    expect(state.timer.status).toBe('ended');
  });

  it('caps quick-fire speed bonus so accuracy always dominates speed', () => {
    const instantCorrect = calculateQuickFirePoints(true, 0, 10_000);
    const slowCorrect = calculateQuickFirePoints(true, 9_900, 10_000);
    const instantWrong = calculateQuickFirePoints(false, 0, 10_000);

    expect(instantWrong).toBe(0);
    expect(instantCorrect).toBe(125);
    expect(slowCorrect).toBeGreaterThanOrEqual(100);
    expect(slowCorrect * 4).toBeGreaterThan(instantCorrect * 3);
  });

  it('throttles live reactions to 1 per 2 seconds and deduplicates offline actionIds', () => {
    const manager = new RoomManager(null);
    const { state } = manager.createRoom(1_000);
    const joined = manager.joinStudent(state.code, 'Rashad');
    if (!joined.ok) throw new Error('Join failed');

    const r1 = manager.handleStudentAction(
      state.code,
      joined.studentId,
      'react-1',
      'STUDENT_REACTION',
      { reaction: 'clap' },
      10_000
    );
    expect(r1.ok).toBe(true);
    expect(state.reactionCounts.clap).toBe(1);

    const replay = manager.handleStudentAction(
      state.code,
      joined.studentId,
      'react-1',
      'STUDENT_REACTION',
      { reaction: 'clap' },
      13_000
    );
    expect(replay.ok).toBe(true);
    expect(state.reactionCounts.clap).toBe(1);

    const throttled = manager.handleStudentAction(
      state.code,
      joined.studentId,
      'react-2',
      'STUDENT_REACTION',
      { reaction: 'idea' },
      11_500
    );
    expect(throttled.ok).toBe(false);
    expect(throttled.error).toBe('REACTION_THROTTLED');

    const r2 = manager.handleStudentAction(
      state.code,
      joined.studentId,
      'react-3',
      'STUDENT_REACTION',
      { reaction: 'idea' },
      12_100
    );
    expect(r2.ok).toBe(true);
    expect(state.reactionCounts.idea).toBe(1);
  });

  it('marks all classroom examples as "Our own interpretation" in i18n', () => {
    expect(en.app.interpretationBadge.toLowerCase()).toContain('our own interpretation');
    for (const id of PHILOSOPHY_ORDER) {
      const phil = en.philosophies[id];
      expect(phil.cards).toHaveLength(3);
      expect(phil.cards[2].isInterpretationExample).toBe(true);
      expect(phil.suggestedRules.every((r) => r.isInterpretationExample)).toBe(true);
    }
    expect(en.whichMoveOptions.every((m) => m.isInterpretationExample)).toBe(true);
  });

  it('supports /api/join name-only entry, 409 NAME_TAKEN, and Exit Ticket end-to-end', async () => {
    const { server } = createAppServer(null);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Expected numeric port');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      // No active room yet -> 404 NO_ACTIVE_ROOM
      const noRoomRes = await fetch(`${baseUrl}/api/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Aysel' }),
      });
      expect(noRoomRes.status).toBe(404);

      const createRes = await fetch(`${baseUrl}/api/rooms`, { method: 'POST' });
      expect(createRes.status).toBe(201);

      const joinRes = await fetch(`${baseUrl}/api/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Aysel' }),
      });
      expect(joinRes.status).toBe(200);
      const joined = (await joinRes.json()) as {
        studentId: string;
        deviceToken: string;
        room: { code: string };
      };

      // Duplicate name from different device -> 409 NAME_TAKEN
      const dupRes = await fetch(`${baseUrl}/api/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Aysel' }),
      });
      expect(dupRes.status).toBe(409);

      // Same deviceToken restores cleanly
      const restoreRes = await fetch(`${baseUrl}/api/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Aysel', deviceToken: joined.deviceToken }),
      });
      expect(restoreRes.status).toBe(200);

      const exitRes = await fetch(`${baseUrl}/api/rooms/${joined.room.code}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'student',
          studentId: joined.studentId,
          actionId: 'exit-1',
          type: 'STUDENT_SUBMIT_EXIT_TICKET',
          payload: {
            mix: {
              essentialism: 20,
              progressivism: 80,
              reconstructionism: 60,
              existentialism: 40,
              constructivism: 90,
            },
            prompts: ['p1', 'p2', 'p3'],
          },
        }),
      });
      expect(exitRes.status).toBe(200);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
