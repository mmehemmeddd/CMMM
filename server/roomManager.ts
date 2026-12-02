import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  PHILOSOPHY_ORDER,
  REACTION_COOLDOWN_MS,
  SESSION_TOTAL_DURATION_MS,
  STAGE_DEFAULT_DURATION_MS,
  STAGE_ORDER,
  calculateQuickFirePoints,
  canTakeOverWriter,
  computeRemainingMs,
  createInitialRoomState,
  getGroupWriterId,
  pickBalancedGroup,
  rebalanceGroups,
} from '../shared/logic.js';
import type {
  EntryVote,
  GroupIdea,
  GroupProposal,
  PhilosophyId,
  ReactionEvent,
  ReactionType,
  RoomState,
  RuleItem,
  RuleTag,
  StageId,
} from '../shared/types.js';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

const QUICK_FIRE_ANSWERS: PhilosophyId[] = [
  'essentialism',
  'progressivism',
  'reconstructionism',
  'existentialism',
  'constructivism',
  'constructivism',
  'existentialism',
  'reconstructionism',
];

export interface StoredRoom {
  state: RoomState;
  hostSecret: string;
  studentTokens: Record<string, string>;
  lastReactionByStudent: Record<string, number>;
  processedActionIds: Set<string>;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
  broadcastState?: boolean;
  reactionEvent?: ReactionEvent;
}

export function sanitizeRoomForStudent(state: RoomState, viewerStudentId?: string): RoomState {
  const maskedIdeas: Record<string, GroupIdea> = {};
  for (const [id, idea] of Object.entries(state.ideas)) {
    if (idea.shared || (viewerStudentId && idea.studentId === viewerStudentId)) {
      maskedIdeas[id] = idea;
    }
  }
  return {
    ...state,
    ideas: maskedIdeas,
  };
}

export class RoomManager {
  private rooms = new Map<string, StoredRoom>();
  private activeRoomCode: string | null = null;
  private persistPath: string | null;
  private persistTimer: NodeJS.Timeout | null = null;

  constructor(persistPath: string | null = path.join(process.cwd(), 'data', 'rooms.json')) {
    this.persistPath = persistPath;
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!this.persistPath || !fs.existsSync(this.persistPath)) return;
    try {
      const raw = fs.readFileSync(this.persistPath, 'utf-8');
      const parsed = JSON.parse(raw) as Array<{
        state: RoomState;
        hostSecret: string;
        studentTokens?: Record<string, string>;
      }>;
      let latestCreatedAt = -1;
      for (const item of parsed) {
        if (item?.state?.code && item.hostSecret) {
          this.rooms.set(item.state.code, {
            state: item.state,
            hostSecret: item.hostSecret,
            studentTokens: item.studentTokens ?? {},
            lastReactionByStudent: {},
            processedActionIds: new Set(),
          });
          if (item.state.createdAt > latestCreatedAt) {
            latestCreatedAt = item.state.createdAt;
            this.activeRoomCode = item.state.code;
          }
        }
      }
    } catch {
      // Ignore corrupt snapshot file on startup
    }
  }

  private schedulePersist(): void {
    if (!this.persistPath) return;
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      if (!this.persistPath) return;
      try {
        fs.mkdirSync(path.dirname(this.persistPath), { recursive: true });
        const serialized = Array.from(this.rooms.values()).map((r) => ({
          state: r.state,
          hostSecret: r.hostSecret,
          studentTokens: r.studentTokens,
        }));
        const tmpPath = `${this.persistPath}.tmp`;
        fs.writeFileSync(tmpPath, JSON.stringify(serialized, null, 2), 'utf-8');
        fs.renameSync(tmpPath, this.persistPath);
      } catch {
        // Non-fatal persistence error
      }
    }, 250);
  }

  private generateCode(): string {
    for (let attempt = 0; attempt < 200; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        const idx = crypto.randomInt(0, ROOM_CODE_ALPHABET.length);
        code += ROOM_CODE_ALPHABET[idx];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new Error('Failed to generate unique room code');
  }

  createRoom(nowMs: number = Date.now()): { state: RoomState; hostSecret: string } {
    const code = this.generateCode();
    const hostSecret = crypto.randomUUID();
    const state = createInitialRoomState(code, nowMs);
    this.rooms.set(code, {
      state,
      hostSecret,
      studentTokens: {},
      lastReactionByStudent: {},
      processedActionIds: new Set(),
    });
    this.activeRoomCode = code;
    this.schedulePersist();
    return { state, hostSecret };
  }

  getRoom(code: string): StoredRoom | undefined {
    return this.rooms.get(code.trim().toUpperCase());
  }

  getActiveRoom(): StoredRoom | undefined {
    if (!this.activeRoomCode) return undefined;
    return this.rooms.get(this.activeRoomCode);
  }

  verifyHost(code: string, hostSecret?: string): boolean {
    const room = this.getRoom(code);
    if (!room || !hostSecret) return false;
    return room.hostSecret === hostSecret;
  }

  joinActiveStudent(
    rawName: string,
    existingStudentId?: string,
    deviceToken?: string,
    nowMs: number = Date.now()
  ):
    | { ok: true; state: RoomState; studentId: string; deviceToken: string; restored: boolean }
    | { ok: false; error: string } {
    const active = this.getActiveRoom();
    if (!active) return { ok: false, error: 'NO_ACTIVE_ROOM' };
    return this.joinStudent(active.state.code, rawName, existingStudentId, deviceToken, nowMs);
  }

  /**
   * Joins a student by unique display name.
   * - If the name already exists AND the device presents a matching token or studentId,
   *   restores that student's exact group and answers.
   * - If the name is taken by a different device/person, rejects with NAME_TAKEN.
   * - New students are immediately placed in the smallest group (random tie-break).
   */
  joinStudent(
    code: string,
    rawName: string,
    existingStudentId?: string,
    deviceToken?: string,
    nowMs: number = Date.now()
  ):
    | { ok: true; state: RoomState; studentId: string; deviceToken: string; restored: boolean }
    | { ok: false; error: string } {
    const room = this.getRoom(code);
    if (!room) return { ok: false, error: 'ROOM_NOT_FOUND' };

    const cleanName = rawName.trim().slice(0, 32);
    if (!cleanName) return { ok: false, error: 'INVALID_NAME' };

    const lowerName = cleanName.toLowerCase();
    const matchedByName = Object.values(room.state.students).find(
      (s) => s.name.trim().toLowerCase() === lowerName
    );

    if (matchedByName) {
      const savedToken = room.studentTokens[matchedByName.id];
      const tokenMatches = Boolean(deviceToken && savedToken && deviceToken === savedToken);
      const idMatches = Boolean(existingStudentId && existingStudentId === matchedByName.id);

      if (!tokenMatches && !idMatches) {
        return { ok: false, error: 'NAME_TAKEN' };
      }

      matchedByName.name = cleanName;
      matchedByName.connected = true;
      matchedByName.disconnectedAt = null;
      const issuedToken = savedToken || crypto.randomUUID();
      room.studentTokens[matchedByName.id] = issuedToken;
      this.schedulePersist();
      return {
        ok: true,
        state: room.state,
        studentId: matchedByName.id,
        deviceToken: issuedToken,
        restored: true,
      };
    }

    // New unique student: immediately assign to smallest group (random tie-break)
    const studentId = crypto.randomUUID();
    const newToken = crypto.randomUUID();
    const groupId = pickBalancedGroup(room.state.students, (max) => crypto.randomInt(0, max));

    room.state.students[studentId] = {
      id: studentId,
      name: cleanName,
      groupId,
      joinedAt: nowMs,
      joinedLate: room.state.started,
      connected: true,
      disconnectedAt: null,
      cardsFlippedCount: 0,
      entryVote: null,
      score: 0,
      exitTicketSubmitted: false,
    };
    room.studentTokens[studentId] = newToken;

    this.schedulePersist();
    return {
      ok: true,
      state: room.state,
      studentId,
      deviceToken: newToken,
      restored: false,
    };
  }

  setStudentConnected(
    code: string,
    studentId: string,
    connected: boolean,
    nowMs: number = Date.now()
  ): boolean {
    const room = this.getRoom(code);
    const student = room?.state.students[studentId];
    if (!student) return false;
    student.connected = connected;
    student.disconnectedAt = connected ? null : nowMs;
    return true;
  }

  handleTeacherAction(
    code: string,
    hostSecret: string,
    type: string,
    payload: Record<string, unknown> = {},
    nowMs: number = Date.now()
  ): ActionResult {
    const stored = this.getRoom(code);
    if (!stored) return { ok: false, error: 'ROOM_NOT_FOUND' };
    if (stored.hostSecret !== hostSecret) return { ok: false, error: 'UNAUTHORIZED' };

    const { state } = stored;

    switch (type) {
      case 'TEACHER_SET_EXPECTED_STUDENTS': {
        const count = Math.max(5, Math.min(200, Math.round(Number(payload.count ?? 25))));
        state.expectedStudents = count;
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_START_SESSION': {
        state.started = true;
        state.sessionEnded = false;
        state.sessionPaused = false;
        state.stage = 'read';
        state.timer = {
          status: 'running',
          durationMs: SESSION_TOTAL_DURATION_MS,
          remainingMsAtPause: SESSION_TOTAL_DURATION_MS,
          endsAtServerMs: nowMs + SESSION_TOTAL_DURATION_MS,
        };
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_END_SESSION': {
        state.sessionEnded = true;
        state.stage = 'exit';
        state.timer.status = 'ended';
        state.timer.remainingMsAtPause = 0;
        state.timer.endsAtServerMs = null;
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_SET_STAGE': {
        const nextStage = String(payload.stage ?? '') as StageId;
        if (!STAGE_ORDER.includes(nextStage)) {
          return { ok: false, error: 'INVALID_STAGE' };
        }
        state.stage = nextStage;
        if (nextStage === 'share' && !state.activePresenterGroupId) {
          state.activePresenterGroupId = 'essentialism';
        }
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_SET_PAUSED': {
        const paused = Boolean(payload.paused);
        state.sessionPaused = paused;
        if (paused && state.timer.status === 'running') {
          state.timer.remainingMsAtPause = computeRemainingMs(state.timer, nowMs);
          state.timer.endsAtServerMs = null;
          state.timer.status = 'paused';
        } else if (!paused && state.timer.status === 'paused') {
          state.timer.status = 'running';
          state.timer.endsAtServerMs = nowMs + state.timer.remainingMsAtPause;
        }
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_REBALANCE_GROUPS': {
        rebalanceGroups(state.students, (max) => crypto.randomInt(0, max));
        for (const id of PHILOSOPHY_ORDER) {
          state.groups[id].writerOverrides = {};
        }
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_ADD_STUDENT': {
        const cleanName = String(payload.name ?? '').trim().slice(0, 32);
        if (!cleanName) return { ok: false, error: 'INVALID_NAME' };
        const joined = this.joinStudent(code, cleanName, undefined, undefined, nowMs);
        if (!joined.ok) return { ok: false, error: joined.error };
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_REMOVE_STUDENT': {
        const studentId = String(payload.studentId ?? '');
        if (!state.students[studentId]) return { ok: false, error: 'STUDENT_NOT_FOUND' };
        delete state.students[studentId];
        delete stored.studentTokens[studentId];
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_MOVE_STUDENT': {
        const studentId = String(payload.studentId ?? '');
        const groupId = String(payload.groupId ?? '') as PhilosophyId;
        if (!state.students[studentId] || !PHILOSOPHY_ORDER.includes(groupId)) {
          return { ok: false, error: 'INVALID_MOVE' };
        }
        const prevGroupId = state.students[studentId].groupId;
        state.students[studentId].groupId = groupId;
        // Clear writer override if moved out
        for (const step of ['decide', 'build'] as const) {
          if (state.groups[prevGroupId].writerOverrides[step] === studentId) {
            delete state.groups[prevGroupId].writerOverrides[step];
          }
        }
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_TIMER_CONTROL': {
        const command = String(payload.command ?? '');
        const timer = state.timer;

        if (command === 'start' || command === 'resume') {
          state.sessionPaused = false;
          if (timer.status === 'running') return { ok: true, broadcastState: true };
          const rem = timer.status === 'ended' ? timer.durationMs : timer.remainingMsAtPause;
          timer.status = 'running';
          timer.endsAtServerMs = nowMs + rem;
        } else if (command === 'pause') {
          state.sessionPaused = true;
          if (timer.status === 'running') {
            timer.remainingMsAtPause = computeRemainingMs(timer, nowMs);
            timer.endsAtServerMs = null;
            timer.status = 'paused';
          }
        } else if (command === 'add_minute') {
          const extra = 60_000;
          timer.durationMs += extra;
          if (timer.status === 'running' && timer.endsAtServerMs !== null) {
            timer.endsAtServerMs += extra;
          } else if (timer.status === 'ended') {
            timer.status = 'paused';
            timer.remainingMsAtPause = extra;
          } else {
            timer.remainingMsAtPause += extra;
          }
        } else if (command === 'end_early') {
          timer.status = 'ended';
          timer.remainingMsAtPause = 0;
          timer.endsAtServerMs = null;
        } else if (command === 'reset') {
          const def = state.started ? SESSION_TOTAL_DURATION_MS : STAGE_DEFAULT_DURATION_MS[state.stage];
          state.timer = {
            status: 'idle',
            durationMs: def,
            remainingMsAtPause: def,
            endsAtServerMs: null,
          };
        } else {
          return { ok: false, error: 'INVALID_TIMER_COMMAND' };
        }

        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_SET_PRESENTER': {
        const groupId = String(payload.groupId ?? '') as PhilosophyId;
        if (!PHILOSOPHY_ORDER.includes(groupId)) {
          return { ok: false, error: 'INVALID_GROUP' };
        }
        state.activePresenterGroupId = groupId;
        const duration = STAGE_DEFAULT_DURATION_MS.share;
        state.timer = {
          status: payload.autoStart ? 'running' : 'idle',
          durationMs: duration,
          remainingMsAtPause: duration,
          endsAtServerMs: payload.autoStart ? nowMs + duration : null,
        };
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_QUICKFIRE_START': {
        const qIndex = Number(payload.questionIndex ?? 0);
        const clampedIndex = Math.max(0, Math.min(QUICK_FIRE_ANSWERS.length - 1, qIndex));
        state.quickFire = {
          active: true,
          questionIndex: clampedIndex,
          startedAtServerMs: nowMs,
          durationMs: 10_000,
          revealed: false,
          answers: {},
        };
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'TEACHER_QUICKFIRE_REVEAL': {
        state.quickFire.active = false;
        state.quickFire.revealed = true;
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      default:
        return { ok: false, error: 'UNKNOWN_TEACHER_ACTION' };
    }
  }

  handleStudentAction(
    code: string,
    studentId: string,
    actionId: string | undefined,
    type: string,
    payload: Record<string, unknown> = {},
    nowMs: number = Date.now()
  ): ActionResult {
    const stored = this.getRoom(code);
    if (!stored) return { ok: false, error: 'ROOM_NOT_FOUND' };

    const student = stored.state.students[studentId];
    if (!student) return { ok: false, error: 'STUDENT_NOT_FOUND' };

    if (actionId) {
      if (stored.processedActionIds.has(actionId)) {
        return { ok: true, broadcastState: false };
      }
      stored.processedActionIds.add(actionId);
      if (stored.processedActionIds.size > 5000) {
        const first = stored.processedActionIds.values().next().value;
        if (first) stored.processedActionIds.delete(first);
      }
    }

    const { state } = stored;

    switch (type) {
      case 'STUDENT_ENTRY_VOTE': {
        const vote = String(payload.vote ?? '') as EntryVote;
        if (vote !== 'quiet' && vote !== 'buzzing') {
          return { ok: false, error: 'INVALID_VOTE' };
        }
        student.entryVote = vote;
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'STUDENT_CARDS_PROGRESS': {
        const count = Math.max(0, Math.min(3, Math.floor(Number(payload.count ?? 0))));
        student.cardsFlippedCount = Math.max(student.cardsFlippedCount, count);
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'STUDENT_TAKEOVER_WRITER': {
        const stageId = String(payload.stageId ?? '') as 'decide' | 'build';
        if (stageId !== 'decide' && stageId !== 'build') {
          return { ok: false, error: 'INVALID_STAGE' };
        }
        if (!canTakeOverWriter(state, student.groupId, stageId, nowMs)) {
          return { ok: false, error: 'WRITER_STILL_ACTIVE' };
        }
        state.groups[student.groupId].writerOverrides[stageId] = student.id;
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'STUDENT_SAVE_IDEA': {
        const stageId = String(payload.stageId ?? '') as 'decide' | 'build';
        if (stageId !== 'decide' && stageId !== 'build') {
          return { ok: false, error: 'INVALID_STAGE' };
        }
        const text = String(payload.text ?? '').trim().slice(0, 320);
        const shared = Boolean(payload.shared);
        const ideaId = `${stageId}:${student.id}`;
        const existing = state.ideas[ideaId];

        state.ideas[ideaId] = {
          id: ideaId,
          stageId,
          groupId: student.groupId,
          studentId: student.id,
          authorName: student.name,
          text,
          shared: existing?.shared ? true : shared,
          upvotes: existing?.upvotes ?? [],
          downvotes: existing?.downvotes ?? [],
          updatedAt: nowMs,
        };
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'STUDENT_SUBMIT_PROPOSAL': {
        const stageId = String(payload.stageId ?? '') as 'decide' | 'build';
        if (stageId !== 'decide' && stageId !== 'build') {
          return { ok: false, error: 'INVALID_STAGE' };
        }
        const kind = String(payload.kind ?? '') as GroupProposal['kind'];
        if (!['move', 'stance', 'rule', 'risk'].includes(kind)) {
          return { ok: false, error: 'INVALID_PROPOSAL_KIND' };
        }
        const text = String(payload.text ?? '').trim().slice(0, 280);
        if (!text) return { ok: false, error: 'EMPTY_PROPOSAL' };

        const propId = crypto.randomUUID();
        const tag = payload.tag as RuleTag | undefined;
        state.proposals[propId] = {
          id: propId,
          stageId,
          groupId: student.groupId,
          authorId: student.id,
          authorName: student.name,
          kind,
          text,
          tag:
            tag === 'teacher_sets' || tag === 'we_set_together' || tag === 'students_decide'
              ? tag
              : undefined,
          upvotes: [student.id],
          downvotes: [],
          accepted: false,
          createdAt: nowMs,
        };
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'STUDENT_VOTE_ITEM': {
        const targetType = String(payload.targetType ?? '');
        const targetId = String(payload.targetId ?? '');
        const vote = String(payload.vote ?? '');
        if (vote !== 'up' && vote !== 'down') return { ok: false, error: 'INVALID_VOTE' };

        const item =
          targetType === 'idea'
            ? state.ideas[targetId]
            : targetType === 'proposal'
            ? state.proposals[targetId]
            : undefined;

        if (!item || item.groupId !== student.groupId) {
          return { ok: false, error: 'ITEM_NOT_FOUND' };
        }

        const alreadyUp = item.upvotes.includes(student.id);
        const alreadyDown = item.downvotes.includes(student.id);
        item.upvotes = item.upvotes.filter((id) => id !== student.id);
        item.downvotes = item.downvotes.filter((id) => id !== student.id);

        if (vote === 'up' && !alreadyUp) {
          item.upvotes.push(student.id);
        } else if (vote === 'down' && !alreadyDown) {
          item.downvotes.push(student.id);
        }

        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'GROUP_UPDATE_DECIDE': {
        const writerId = getGroupWriterId(state, student.groupId, 'decide', nowMs);
        if (writerId && writerId !== student.id) {
          return { ok: false, error: 'NOT_WRITER' };
        }

        const group = state.groups[student.groupId];
        if (payload.whoDecidesStance !== undefined) {
          const stance = payload.whoDecidesStance as RuleTag | null;
          if (
            stance === null ||
            stance === 'teacher_sets' ||
            stance === 'we_set_together' ||
            stance === 'students_decide'
          ) {
            group.whoDecidesStance = stance;
          }
        }
        if (payload.scenarioMoveId !== undefined) {
          group.scenarioMoveId = payload.scenarioMoveId ? String(payload.scenarioMoveId) : null;
        }
        if (payload.scenarioResponse !== undefined) {
          group.scenarioResponse = String(payload.scenarioResponse ?? '').slice(0, 400);
          const author = payload.mergedFromAuthor
            ? String(payload.mergedFromAuthor).slice(0, 32)
            : student.name;
          if (!group.scenarioAuthors.includes(author)) {
            group.scenarioAuthors.push(author);
          }
        }
        if (payload.acceptProposalId) {
          const prop = state.proposals[String(payload.acceptProposalId)];
          if (prop && prop.groupId === student.groupId) {
            prop.accepted = true;
          }
        }

        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'STUDENT_QUICKFIRE_ANSWER': {
        const qf = state.quickFire;
        if (!qf.active || qf.startedAtServerMs === null) {
          return { ok: false, error: 'QUICKFIRE_INACTIVE' };
        }
        if (qf.answers[studentId]) {
          return { ok: true, broadcastState: false };
        }
        const choice = String(payload.choice ?? '') as PhilosophyId;
        if (!PHILOSOPHY_ORDER.includes(choice)) {
          return { ok: false, error: 'INVALID_CHOICE' };
        }
        const elapsedMs = nowMs - qf.startedAtServerMs;
        if (elapsedMs > qf.durationMs + 750) {
          return { ok: false, error: 'QUICKFIRE_EXPIRED' };
        }
        const expected = QUICK_FIRE_ANSWERS[qf.questionIndex] ?? 'essentialism';
        const correct = choice === expected;
        const points = calculateQuickFirePoints(correct, elapsedMs, qf.durationMs);

        qf.answers[studentId] = {
          studentId,
          groupId: student.groupId,
          choice,
          answeredAtServerMs: nowMs,
          pointsAwarded: points,
          correct,
        };
        student.score += points;
        state.groups[student.groupId].quickFireScore += points;
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'GROUP_UPDATE_BUILD': {
        const writerId = getGroupWriterId(state, student.groupId, 'build', nowMs);
        if (writerId && writerId !== student.id) {
          return { ok: false, error: 'NOT_WRITER' };
        }

        const group = state.groups[student.groupId];
        if (Array.isArray(payload.rules)) {
          const cleanRules: RuleItem[] = payload.rules
            .slice(0, 3)
            .map((raw, idx) => {
              const item = raw as Partial<RuleItem>;
              const tag: RuleTag =
                item.tag === 'teacher_sets' ||
                item.tag === 'we_set_together' ||
                item.tag === 'students_decide'
                  ? item.tag
                  : 'we_set_together';
              return {
                id: String(item.id || `rule-${idx}-${nowMs}`),
                text: String(item.text || '').trim().slice(0, 200),
                tag,
                isInterpretationExample: Boolean(item.isInterpretationExample),
                authorName: item.authorName ? String(item.authorName).slice(0, 32) : student.name,
              };
            })
            .filter((r) => r.text.length > 0);
          group.rules = cleanRules;
        }
        if (payload.risk !== undefined) {
          group.risk = String(payload.risk ?? '').slice(0, 300);
          group.riskAuthorName = payload.riskAuthorName
            ? String(payload.riskAuthorName).slice(0, 32)
            : student.name;
        }
        if (payload.acceptProposalId) {
          const prop = state.proposals[String(payload.acceptProposalId)];
          if (prop && prop.groupId === student.groupId) {
            prop.accepted = true;
          }
        }
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'STUDENT_RATE_PRESENTATION': {
        const targetGroupId = String(payload.targetGroupId ?? '') as PhilosophyId;
        if (!PHILOSOPHY_ORDER.includes(targetGroupId)) {
          return { ok: false, error: 'INVALID_GROUP' };
        }
        const stars = Math.max(1, Math.min(5, Math.round(Number(payload.stars ?? 5))));
        const note = String(payload.note ?? '').trim().slice(0, 280);
        const key = `${studentId}:${targetGroupId}`;
        state.ratings[key] = {
          studentId,
          studentName: student.name,
          fromGroupId: student.groupId,
          targetGroupId,
          stars,
          note,
          updatedAt: nowMs,
        };
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      case 'STUDENT_REACTION': {
        const typeStr = String(payload.reaction ?? '') as ReactionType;
        if (typeStr !== 'clap' && typeStr !== 'idea' && typeStr !== 'question') {
          return { ok: false, error: 'INVALID_REACTION' };
        }
        const lastAt = stored.lastReactionByStudent[studentId] ?? 0;
        if (nowMs - lastAt < REACTION_COOLDOWN_MS) {
          return { ok: false, error: 'REACTION_THROTTLED' };
        }
        stored.lastReactionByStudent[studentId] = nowMs;
        state.reactionCounts[typeStr] += 1;
        const reactionEvent: ReactionEvent = {
          id: crypto.randomUUID(),
          type: typeStr,
          studentName: student.name,
          groupId: student.groupId,
          createdAt: nowMs,
        };
        return { ok: true, broadcastState: true, reactionEvent };
      }

      case 'STUDENT_SUBMIT_EXIT_TICKET': {
        const rawMix = (payload.mix ?? {}) as Record<string, unknown>;
        const mix = {} as Record<PhilosophyId, number>;
        for (const id of PHILOSOPHY_ORDER) {
          const val = Number(rawMix[id] ?? 50);
          mix[id] = Number.isFinite(val) ? Math.max(0, Math.min(100, Math.round(val))) : 50;
        }
        const rawPrompts = Array.isArray(payload.prompts) ? payload.prompts : [];
        const prompts: [string, string, string] = [
          String(rawPrompts[0] ?? '').trim().slice(0, 280),
          String(rawPrompts[1] ?? '').trim().slice(0, 280),
          String(rawPrompts[2] ?? '').trim().slice(0, 280),
        ];

        state.exitTickets[studentId] = {
          studentId,
          studentName: student.name,
          groupId: student.groupId,
          mix,
          prompts,
          submittedAt: nowMs,
        };
        student.exitTicketSubmitted = true;
        this.schedulePersist();
        return { ok: true, broadcastState: true };
      }

      default:
        return { ok: false, error: 'UNKNOWN_STUDENT_ACTION' };
    }
  }
}
