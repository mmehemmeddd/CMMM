import { describe, expect, it } from 'vitest';
import {
  PHILOSOPHY_ORDER,
  calculateQuickFirePoints,
  computeRemainingMs,
  countReadyGroups,
  getGroupWriterId,
} from '../shared/logic.js';
import { RoomManager, sanitizeRoomForStudent } from '../server/roomManager.js';
import { createAppServer } from '../server/index.js';
import { en } from '../src/i18n/en.js';

describe('Philosophy Lab RoomManager & Logic', () => {
  it('randomly assigns 25 joining students evenly across 5 groups, allows 1 re-shuffle, and restores same-name joins', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(1_000);
    expect(state.code).toMatch(/^[A-Z]{4}$/);

    const ids: string[] = [];
    for (let i = 1; i <= 25; i++) {
      const res = manager.joinActiveStudent(`Student ${i}`, undefined, 1_000 + i);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(state.students[res.studentId].groupId).not.toBeNull();
        ids.push(res.studentId);
      }
    }

    const counts = Object.fromEntries(PHILOSOPHY_ORDER.map((id) => [id, 0]));
    for (const s of Object.values(state.students)) {
      expect(s.groupId).not.toBeNull();
      counts[s.groupId!] += 1;
    }
    for (const id of PHILOSOPHY_ORDER) {
      expect(counts[id]).toBe(5);
    }

    // Reopen on another device with same name (case-insensitive) -> restores exact studentId & group
    const originalGroup = state.students[ids[0]].groupId;
    const rejoin = manager.joinActiveStudent('student 1', undefined, 6_000);
    expect(rejoin.ok).toBe(true);
    if (rejoin.ok) {
      expect(rejoin.studentId).toBe(ids[0]);
      expect(state.students[rejoin.studentId].groupId).toBe(originalGroup);
    }

    // Teacher can re-shuffle ONCE, then blocked on 2nd re-shuffle
    const redraw1 = manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_DRAW_GROUPS', {}, 7_000);
    expect(redraw1.ok).toBe(true);
    expect(state.redrawCount).toBe(1);

    const redraw2 = manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_DRAW_GROUPS', {}, 8_000);
    expect(redraw2.ok).toBe(false);
    expect(redraw2.error).toBe('REDRAW_LIMIT_REACHED');
  });

  it('tracks "I\'m here" arrival per group and supports late joiners + manual removal', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(1_000);

    const students = ['A', 'B', 'C', 'D', 'E'].map((name, i) => {
      const r = manager.joinStudent(state.code, name, undefined, 1_000 + i);
      if (!r.ok) throw new Error('Join failed');
      return r.studentId;
    });

    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_DRAW_GROUPS', {}, 2_000);
    expect(countReadyGroups(state.students)).toBe(0);

    for (const sid of students) {
      const res = manager.handleStudentAction(state.code, sid, `here-${sid}`, 'STUDENT_CONFIRM_ARRIVED');
      expect(res.ok).toBe(true);
    }
    expect(countReadyGroups(state.students)).toBe(5);

    // Late joiner auto-placed into smallest group and starts unarrived
    const late = manager.joinStudent(state.code, 'Latecomer', undefined, 3_000);
    expect(late.ok).toBe(true);
    if (!late.ok) return;
    expect(state.students[late.studentId].groupId).not.toBeNull();
    expect(state.students[late.studentId].arrivedInGroup).toBe(false);
    expect(countReadyGroups(state.students)).toBe(4);

    // Removing absent student makes all 5 groups ready again
    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_REMOVE_STUDENT', {
      studentId: late.studentId,
    });
    expect(countReadyGroups(state.students)).toBe(5);
  });

  it('enforces rotating Writer per stage, keeps private ideas hidden until shared, and records proposals & votes', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(1_000);

    const s1 = manager.joinStudent(state.code, 'Nigar', undefined, 1_001);
    const s2 = manager.joinStudent(state.code, 'Tural', undefined, 1_002);
    if (!s1.ok || !s2.ok) throw new Error('Join failed');

    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_DRAW_GROUPS', {}, 2_000);
    // Put both in essentialism so they share a group
    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_MOVE_STUDENT', {
      studentId: s1.studentId,
      groupId: 'essentialism',
    });
    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_MOVE_STUDENT', {
      studentId: s2.studentId,
      groupId: 'essentialism',
    });
    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_SET_STAGE', { stage: 'build' });

    const decideWriter = getGroupWriterId(state.students, 'essentialism', 'decide');
    const buildWriter = getGroupWriterId(state.students, 'essentialism', 'build');
    expect(decideWriter).not.toBe(buildWriter);

    const nonWriter = buildWriter === s1.studentId ? s2.studentId : s1.studentId;

    // Private idea hidden from teammate until shared
    manager.handleStudentAction(state.code, nonWriter, 'idea-priv', 'STUDENT_SAVE_IDEA', {
      stageId: 'build',
      text: 'Private draft rule',
      shared: false,
    });
    const viewByWriter = sanitizeRoomForStudent(state, buildWriter!);
    expect(Object.keys(viewByWriter.ideas)).toHaveLength(0);
    const viewByAuthor = sanitizeRoomForStudent(state, nonWriter);
    expect(Object.keys(viewByAuthor.ideas)).toHaveLength(1);

    // Sharing idea exposes it with authorName
    manager.handleStudentAction(state.code, nonWriter, 'idea-share', 'STUDENT_SAVE_IDEA', {
      stageId: 'build',
      text: 'Shared draft rule',
      shared: true,
    });
    const viewAfterShare = sanitizeRoomForStudent(state, buildWriter!);
    expect(Object.keys(viewAfterShare.ideas)).toHaveLength(1);

    // Non-writer cannot edit shared group build directly
    const blockedEdit = manager.handleStudentAction(state.code, nonWriter, 'edit-1', 'GROUP_UPDATE_BUILD', {
      risk: 'Should be blocked',
    });
    expect(blockedEdit.ok).toBe(false);
    expect(blockedEdit.error).toBe('NOT_WRITER');

    // Non-writer CAN propose & vote
    const propRes = manager.handleStudentAction(state.code, nonWriter, 'prop-1', 'STUDENT_SUBMIT_PROPOSAL', {
      stageId: 'build',
      kind: 'rule',
      text: 'Wait 5 seconds before calling out',
      tag: 'teacher_sets',
    });
    expect(propRes.ok).toBe(true);
    const propId = Object.keys(state.proposals)[0];
    manager.handleStudentAction(state.code, buildWriter!, 'vote-1', 'STUDENT_VOTE_ITEM', {
      targetType: 'proposal',
      targetId: propId,
      vote: 'up',
    });
    expect(state.proposals[propId].upvotes).toHaveLength(2);

    // Writer CAN update build & accept proposal
    const writerEdit = manager.handleStudentAction(state.code, buildWriter!, 'edit-2', 'GROUP_UPDATE_BUILD', {
      rules: [
        {
          id: 'r1',
          text: state.proposals[propId].text,
          tag: 'teacher_sets',
          authorName: state.proposals[propId].authorName,
        },
      ],
      risk: 'Too rigid if overused',
      acceptProposalId: propId,
    });
    expect(writerEdit.ok).toBe(true);
    expect(state.proposals[propId].accepted).toBe(true);
    expect(state.groups.essentialism.rules[0].authorName).toBe(state.students[nonWriter].name);
  });

  it('prevents students from acting on locked stages', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(1_000);
    const joined = manager.joinStudent(state.code, 'Leyla');
    if (!joined.ok) throw new Error('Join failed');

    const lockedVote = manager.handleStudentAction(
      state.code,
      joined.studentId,
      'act-1',
      'STUDENT_ENTRY_VOTE',
      { vote: 'quiet' }
    );
    expect(lockedVote.ok).toBe(false);
    expect(lockedVote.error).toBe('STAGE_LOCKED');

    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_SET_STAGE', {
      stage: 'entry',
    });

    const allowedVote = manager.handleStudentAction(
      state.code,
      joined.studentId,
      'act-2',
      'STUDENT_ENTRY_VOTE',
      { vote: 'buzzing' }
    );
    expect(allowedVote.ok).toBe(true);
    expect(state.students[joined.studentId].entryVote).toBe('buzzing');
  });

  it('syncs timer controls: start, pause, +1 minute, and end early', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(10_000);

    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_SET_STAGE', { stage: 'share' }, 10_000);
    expect(state.timer.durationMs).toBe(60_000);

    manager.handleTeacherAction(
      state.code,
      hostSecret,
      'TEACHER_TIMER_CONTROL',
      { command: 'start' },
      20_000
    );
    expect(computeRemainingMs(state.timer, 35_000)).toBe(45_000);

    manager.handleTeacherAction(
      state.code,
      hostSecret,
      'TEACHER_TIMER_CONTROL',
      { command: 'add_minute' },
      35_000
    );
    expect(computeRemainingMs(state.timer, 35_000)).toBe(105_000);

    manager.handleTeacherAction(
      state.code,
      hostSecret,
      'TEACHER_TIMER_CONTROL',
      { command: 'pause' },
      40_000
    );
    expect(computeRemainingMs(state.timer, 99_000)).toBe(100_000);

    manager.handleTeacherAction(
      state.code,
      hostSecret,
      'TEACHER_TIMER_CONTROL',
      { command: 'end_early' },
      45_000
    );
    expect(computeRemainingMs(state.timer, 45_000)).toBe(0);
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
    const { state, hostSecret } = manager.createRoom(1_000);
    const joined = manager.joinStudent(state.code, 'Rashad');
    if (!joined.ok) throw new Error('Join failed');

    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_SET_STAGE', { stage: 'share' });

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

  it('supports HTTP room creation, join, draw, and action endpoints end-to-end', async () => {
    const { server } = createAppServer(null);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Expected numeric port');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const createRes = await fetch(`${baseUrl}/api/rooms`, { method: 'POST' });
      expect(createRes.status).toBe(201);
      const created = (await createRes.json()) as {
        room: { code: string };
        hostSecret: string;
      };

      const activeRes = await fetch(`${baseUrl}/api/active-room`);
      expect(activeRes.status).toBe(200);
      const activeInfo = (await activeRes.json()) as { active: boolean; roomCode: string };
      expect(activeInfo.active).toBe(true);
      expect(activeInfo.roomCode).toBe(created.room.code);

      // Student joins with ONLY a name via /api/join (no room code required)
      const joinRes = await fetch(`${baseUrl}/api/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Aysel' }),
      });
      expect(joinRes.status).toBe(200);
      const joined = (await joinRes.json()) as { studentId: string; room: { students: Record<string, { groupId: string | null }> } };
      expect(joined.room.students[joined.studentId].groupId).not.toBeNull();

      const drawRes = await fetch(`${baseUrl}/api/rooms/${created.room.code}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'host',
          hostSecret: created.hostSecret,
          type: 'TEACHER_DRAW_GROUPS',
        }),
      });
      expect(drawRes.status).toBe(200);

      const unlockRes = await fetch(`${baseUrl}/api/rooms/${created.room.code}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'host',
          hostSecret: created.hostSecret,
          type: 'TEACHER_SET_STAGE',
          payload: { stage: 'exit' },
        }),
      });
      expect(unlockRes.status).toBe(200);

      const exitRes = await fetch(`${baseUrl}/api/rooms/${created.room.code}/action`, {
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
      const exitData = (await exitRes.json()) as {
        room: { exitTickets: Record<string, unknown> };
      };
      expect(Object.keys(exitData.room.exitTickets)).toHaveLength(1);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
