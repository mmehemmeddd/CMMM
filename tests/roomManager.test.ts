import { describe, expect, it } from 'vitest';
import {
  PHILOSOPHY_ORDER,
  STAGE_DEFAULT_DURATION_MS,
  calculateQuickFirePoints,
  computeRemainingMs,
  getGroupBuildRiskTally,
  getGroupBuildRulesSummary,
  getGroupDecideMoveTally,
  getGroupProgress,
} from '../shared/logic.js';
import { RoomManager } from '../server/roomManager.js';
import { createAppServer } from '../server/index.js';
import { en } from '../src/i18n/en.js';

describe('Philosophy Lab Closed-Format Engine', () => {
  it('balances 25 students across 5 groups, enforces unique names, and restores via deviceToken', () => {
    const manager = new RoomManager(null);
    const { state } = manager.createRoom(1_000);
    expect(state.code).toMatch(/^[A-Z]{4}$/);

    const tokens: Array<{ studentId: string; deviceToken: string }> = [];
    for (let i = 1; i <= 25; i++) {
      const res = manager.joinActiveStudent(`Student ${i}`, undefined, undefined, 1_000 + i);
      expect(res.ok).toBe(true);
      if (res.ok) tokens.push({ studentId: res.studentId, deviceToken: res.deviceToken });
    }

    const counts = Object.fromEntries(PHILOSOPHY_ORDER.map((id) => [id, 0]));
    for (const s of Object.values(state.students)) counts[s.groupId] += 1;
    for (const id of PHILOSOPHY_ORDER) expect(counts[id]).toBe(5);

    const dup = manager.joinActiveStudent('student 1', undefined, 'wrong-token', 5_000);
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error).toBe('NAME_TAKEN');

    const restored = manager.joinActiveStudent('student 1', undefined, tokens[0].deviceToken, 6_000);
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.restored).toBe(true);
      expect(restored.studentId).toBe(tokens[0].studentId);
    }
  });

  it('aggregates equal group votes automatically and supports 1-tap tie-breaks', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(1_000);
    const s1 = manager.joinActiveStudent('Nigar', undefined, undefined, 1_001);
    const s2 = manager.joinActiveStudent('Tural', undefined, undefined, 1_002);
    const s3 = manager.joinActiveStudent('Leyla', undefined, undefined, 1_003);
    if (!s1.ok || !s2.ok || !s3.ok) throw new Error('Join failed');

    for (const s of [s1, s2, s3]) {
      manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_MOVE_STUDENT', {
        studentId: s.studentId,
        groupId: 'essentialism',
      });
    }

    // Equal voting (no Writer block!)
    manager.handleStudentAction(state.code, s1.studentId, 'm1', 'STUDENT_DECIDE_MOVE', { choiceId: 'dm-remind' });
    manager.handleStudentAction(state.code, s2.studentId, 'm2', 'STUDENT_DECIDE_MOVE', { choiceId: 'dm-hint' });
    expect(getGroupDecideMoveTally(state, 'essentialism').isTied).toBe(true);

    // 3rd student breaks tie by voting dm-remind -> wins automatically
    manager.handleStudentAction(state.code, s3.studentId, 'm3', 'STUDENT_DECIDE_MOVE', { choiceId: 'dm-remind' });
    const moveTally = getGroupDecideMoveTally(state, 'essentialism');
    expect(moveTally.isTied).toBe(false);
    expect(moveTally.winner).toBe('dm-remind');

    // Pick 3 of 8 rules + risk -> top 3 most-voted become group rules
    manager.handleStudentAction(state.code, s1.studentId, 'r1', 'STUDENT_BUILD_RULES', {
      ruleIds: ['rr-1', 'rr-2', 'rr-5'],
    });
    manager.handleStudentAction(state.code, s2.studentId, 'r2', 'STUDENT_BUILD_RULES', {
      ruleIds: ['rr-1', 'rr-2', 'rr-4'],
    });
    const rulesSum = getGroupBuildRulesSummary(state, 'essentialism');
    expect(rulesSum.topRules.slice(0, 2)).toEqual(['rr-1', 'rr-2']);
    expect(rulesSum.topRules).toHaveLength(3);

    manager.handleStudentAction(state.code, s1.studentId, 'rk1', 'STUDENT_BUILD_RISK', { riskId: 'rk-noisy' });
    manager.handleStudentAction(state.code, s2.studentId, 'rk2', 'STUDENT_BUILD_RISK', { riskId: 'rk-slow' });
    expect(getGroupBuildRiskTally(state, 'essentialism').isTied).toBe(true);

    // 1-tap tie-break resolves tie
    manager.handleStudentAction(state.code, s1.studentId, 'tb1', 'STUDENT_TIEBREAK', {
      field: 'buildRisk',
      value: 'rk-slow',
    });
    const riskTally = getGroupBuildRiskTally(state, 'essentialism');
    expect(riskTally.isTied).toBe(false);
    expect(riskTally.winner).toBe('rk-slow');

    // Progress summary updates automatically
    manager.handleStudentAction(state.code, s1.studentId, 'c1', 'STUDENT_CARD_CHECK', { cardId: 'ess-1', status: 'got_it' });
    manager.handleStudentAction(state.code, s1.studentId, 'c2', 'STUDENT_CARD_CHECK', { cardId: 'ess-2', status: 'got_it' });
    manager.handleStudentAction(state.code, s1.studentId, 'c3', 'STUDENT_CARD_CHECK', { cardId: 'ess-3', status: 'unsure' });
    manager.handleStudentAction(state.code, s1.studentId, 'd1', 'STUDENT_DECIDE_DIAL', { tag: 'teacher_sets' });
    const prog = getGroupProgress(state, 'essentialism');
    expect(prog.readDone).toBe(true);
    expect(prog.decideDone).toBe(true);
    expect(prog.buildDone).toBe(true);
    expect(prog.percent).toBe(60);
  });

  it('starts on Start Group Work, auto-advances steps when timer ends, and marks late joiners', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(10_000);
    expect(state.started).toBe(false);

    const early = manager.joinActiveStudent('Early', undefined, undefined, 11_000);
    if (!early.ok) throw new Error('Join failed');
    expect(state.students[early.studentId].joinedLate).toBe(false);

    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_START_SESSION', {}, 20_000);
    expect(state.started).toBe(true);
    expect(state.stage).toBe('read');
    expect(state.timer.durationMs).toBe(STAGE_DEFAULT_DURATION_MS.read);
    expect(computeRemainingMs(state.timer, 50_000)).toBe(90_000);

    // Late joiner after start
    const late = manager.joinActiveStudent('LateStudent', undefined, undefined, 55_000);
    if (!late.ok) throw new Error('Join failed');
    expect(state.students[late.studentId].joinedLate).toBe(true);

    // Timer expires at 140_000 -> auto-advances from read -> decide
    const changed = manager.tickAutoAdvance(140_000);
    expect(changed).toEqual([state.code]);
    expect(state.stage).toBe('decide');
    expect(state.timer.durationMs).toBe(STAGE_DEFAULT_DURATION_MS.decide);

    // Teacher Skip Step advances decide -> build
    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_SKIP_STEP', {}, 150_000);
    expect(state.stage).toBe('build');
  });

  it('re-balances groups so sizes differ by at most 1', () => {
    const manager = new RoomManager(null);
    const { state, hostSecret } = manager.createRoom(1_000);
    const ids: string[] = [];
    for (let i = 1; i <= 10; i++) {
      const r = manager.joinActiveStudent(`P${i}`, undefined, undefined, 1_000 + i);
      if (r.ok) ids.push(r.studentId);
    }
    for (const id of ids) {
      manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_MOVE_STUDENT', {
        studentId: id,
        groupId: 'essentialism',
      });
    }
    manager.handleTeacherAction(state.code, hostSecret, 'TEACHER_REBALANCE_GROUPS');
    const counts = Object.fromEntries(PHILOSOPHY_ORDER.map((id) => [id, 0]));
    for (const s of Object.values(state.students)) counts[s.groupId] += 1;
    for (const id of PHILOSOPHY_ORDER) expect(counts[id]).toBe(2);
  });

  it('caps quick-fire speed bonus and throttles live reactions to 1 per 2s', () => {
    expect(calculateQuickFirePoints(false, 0, 10_000)).toBe(0);
    expect(calculateQuickFirePoints(true, 0, 10_000)).toBe(125);
    expect(calculateQuickFirePoints(true, 9_900, 10_000) * 4).toBeGreaterThan(125 * 3);

    const manager = new RoomManager(null);
    const { state } = manager.createRoom(1_000);
    const joined = manager.joinStudent(state.code, 'Rashad');
    if (!joined.ok) throw new Error('Join failed');

    expect(
      manager.handleStudentAction(state.code, joined.studentId, 'r1', 'STUDENT_REACTION', { reaction: 'clap' }, 10_000).ok
    ).toBe(true);
    expect(
      manager.handleStudentAction(state.code, joined.studentId, 'r2', 'STUDENT_REACTION', { reaction: 'idea' }, 11_000).ok
    ).toBe(false);
    expect(
      manager.handleStudentAction(state.code, joined.studentId, 'r3', 'STUDENT_REACTION', { reaction: 'idea' }, 12_100).ok
    ).toBe(true);
  });

  it('marks all classroom examples as "Our own interpretation" in i18n', () => {
    expect(en.app.interpretationBadge.toLowerCase()).toContain('our own interpretation');
    for (const id of PHILOSOPHY_ORDER) {
      expect(en.philosophies[id].cards).toHaveLength(3);
      expect(en.philosophies[id].cards[2].isInterpretationExample).toBe(true);
    }
    expect(en.decideMoveOptions.every((m) => m.isInterpretationExample)).toBe(true);
    expect(en.readyRules.every((r) => r.isInterpretationExample)).toBe(true);
  });

  it('supports /api/join and closed Exit Ticket over HTTP end-to-end', async () => {
    const { server } = createAppServer(null);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Expected numeric port');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const noRoomRes = await fetch(`${baseUrl}/api/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Aysel' }),
      });
      expect(noRoomRes.status).toBe(404);

      await fetch(`${baseUrl}/api/rooms`, { method: 'POST' });
      const joinRes = await fetch(`${baseUrl}/api/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Aysel' }),
      });
      expect(joinRes.status).toBe(200);
      const joined = (await joinRes.json()) as {
        studentId: string;
        room: { code: string };
      };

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
            answers: ['eq1-b', 'eq2-b', 'eq3-c'],
          },
        }),
      });
      expect(exitRes.status).toBe(200);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('records timestamps, 80-char optional step notes, mistake choice, and Messi placeholder only', () => {
    expect(en.landing.displayNamePlaceholder).toBe('e.g. Messi');
    expect(JSON.stringify(en.decideMoveOptions).toLowerCase()).not.toContain('messi');
    expect(JSON.stringify(en.readyRules).toLowerCase()).not.toContain('football');

    const manager = new RoomManager(null);
    const { state } = manager.createRoom(1_000);
    const joined = manager.joinStudent(state.code, 'MessiFan', undefined, undefined, 2_000);
    if (!joined.ok) throw new Error('Join failed');

    manager.handleStudentAction(
      state.code,
      joined.studentId,
      'mist-1',
      'STUDENT_DECIDE_MISTAKE',
      { choiceId: 'dmk-hint' },
      3_000
    );
    const longNote = 'x'.repeat(120);
    manager.handleStudentAction(
      state.code,
      joined.studentId,
      'note-1',
      'STUDENT_STEP_NOTE',
      { stageId: 'decide', text: longNote },
      4_000
    );

    const st = state.students[joined.studentId];
    expect(st.decideMistakeChoice).toBe('dmk-hint');
    expect(st.answerTimestamps.decideMistake).toBe(3_000);
    expect(st.stepNotes.decide?.text).toHaveLength(80);
    expect(st.stepNotes.decide?.updatedAt).toBe(4_000);
  });
});
