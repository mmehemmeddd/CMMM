import type {
  ManagementModelId,
  PhilosophyId,
  RoomState,
  RuleTag,
  StageId,
  Student,
  TimerState,
} from './types.js';

export const PHILOSOPHY_ORDER: PhilosophyId[] = [
  'essentialism',
  'progressivism',
  'reconstructionism',
  'existentialism',
  'constructivism',
];

export const STAGE_ORDER: StageId[] = ['read', 'decide', 'build', 'share', 'exit'];

export interface PhilosophyTheme {
  id: PhilosophyId;
  groupNumber: number;
  hex: string;
  hexLight: string;
  hexDark: string;
  model: ManagementModelId;
}

export const PHILOSOPHY_THEMES: Record<PhilosophyId, PhilosophyTheme> = {
  essentialism: {
    id: 'essentialism',
    groupNumber: 1,
    hex: '#2563EB',
    hexLight: '#DBEAFE',
    hexDark: '#1E3A8A',
    model: 'interventionist',
  },
  progressivism: {
    id: 'progressivism',
    groupNumber: 2,
    hex: '#059669',
    hexLight: '#D1FAE5',
    hexDark: '#064E3B',
    model: 'interactionalist',
  },
  reconstructionism: {
    id: 'reconstructionism',
    groupNumber: 3,
    hex: '#D97706',
    hexLight: '#FEF3C7',
    hexDark: '#78350F',
    model: 'interactionalist',
  },
  existentialism: {
    id: 'existentialism',
    groupNumber: 4,
    hex: '#E11D48',
    hexLight: '#FFE4E6',
    hexDark: '#881337',
    model: 'non_interventionist',
  },
  constructivism: {
    id: 'constructivism',
    groupNumber: 5,
    hex: '#7C3AED',
    hexLight: '#EDE9FE',
    hexDark: '#4C1D95',
    model: 'interactionalist',
  },
};

export const SESSION_TOTAL_DURATION_MS = 600_000; // 10 minutes

export const STAGE_DEFAULT_DURATION_MS: Record<StageId, number> = {
  read: 120_000,   // 2 min
  decide: 120_000, // 2 min
  build: 180_000,  // 3 min
  share: 120_000,  // 2 min
  exit: 60_000,    // 1 min
};

export const QUICK_FIRE_DURATION_MS = 10_000;
export const QUICK_FIRE_BASE_POINTS = 100;
export const QUICK_FIRE_MAX_SPEED_BONUS = 25;
export const REACTION_COOLDOWN_MS = 2_000;
export const WRITER_TAKEOVER_MS = 30_000;
export const DEFAULT_EXPECTED_STUDENTS = 25;

export function getStageIndex(stage: StageId): number {
  return STAGE_ORDER.indexOf(stage);
}

export function getGroupNumber(groupId: PhilosophyId): number {
  return PHILOSOPHY_THEMES[groupId].groupNumber;
}

export function getGroupMembers(
  students: Record<string, Student>,
  groupId: PhilosophyId
): Student[] {
  return Object.values(students)
    .filter((s) => s.groupId === groupId)
    .sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id));
}

export function isStudentAvailableAsWriter(
  student: Student | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!student) return false;
  if (student.connected) return true;
  if (student.disconnectedAt === null) return true;
  return nowMs - student.disconnectedAt < WRITER_TAKEOVER_MS;
}

/**
 * Deterministic rotating Writer per step.
 * Automatically skips members who have been offline for >= 30 seconds.
 */
export function getGroupWriterId(
  room: RoomState,
  groupId: PhilosophyId,
  stageId: 'decide' | 'build',
  nowMs: number = Date.now()
): string | null {
  const members = getGroupMembers(room.students, groupId);
  if (members.length === 0) return null;

  const overrideId = room.groups[groupId]?.writerOverrides?.[stageId];
  if (overrideId) {
    const overrideMember = members.find((m) => m.id === overrideId);
    if (overrideMember && isStudentAvailableAsWriter(overrideMember, nowMs)) {
      return overrideMember.id;
    }
  }

  const baseIdx = Math.max(0, getStageIndex(stageId)) % members.length;
  for (let offset = 0; offset < members.length; offset++) {
    const candidate = members[(baseIdx + offset) % members.length];
    if (isStudentAvailableAsWriter(candidate, nowMs)) {
      return candidate.id;
    }
  }

  return members[baseIdx].id;
}

export function canTakeOverWriter(
  room: RoomState,
  groupId: PhilosophyId,
  stageId: 'decide' | 'build',
  nowMs: number = Date.now()
): boolean {
  const writerId = getGroupWriterId(room, groupId, stageId);
  if (!writerId) return false;
  const writer = room.students[writerId];
  if (!writer || writer.connected) return false;
  if (writer.disconnectedAt === null) return false;
  return nowMs - writer.disconnectedAt >= WRITER_TAKEOVER_MS;
}

export interface GroupProgressSummary {
  readDone: boolean;
  decideDone: boolean;
  buildDone: boolean;
  shareDone: boolean;
  exitDone: boolean;
  completedSteps: number;
  totalSteps: number;
  percent: number;
}

export function getGroupProgress(room: RoomState, groupId: PhilosophyId): GroupProgressSummary {
  const members = getGroupMembers(room.students, groupId);
  const group = room.groups[groupId];

  const readDone = members.some((m) => m.cardsFlippedCount >= 3);
  const decideDone = Boolean(group?.scenarioResponse.trim());
  const buildDone = (group?.rules.length ?? 0) >= 3 && Boolean(group?.risk.trim());
  const shareDone = Object.values(room.ratings).some((r) => r.fromGroupId === groupId);
  const exitDone = members.length > 0 && members.some((m) => m.exitTicketSubmitted);

  const flags = [readDone, decideDone, buildDone, shareDone, exitDone];
  const completedSteps = flags.filter(Boolean).length;
  return {
    readDone,
    decideDone,
    buildDone,
    shareDone,
    exitDone,
    completedSteps,
    totalSteps: 5,
    percent: Math.round((completedSteps / 5) * 100),
  };
}

export function calculateQuickFirePoints(
  correct: boolean,
  elapsedMs: number,
  durationMs: number = QUICK_FIRE_DURATION_MS
): number {
  if (!correct) return 0;
  const clampedElapsed = Math.max(0, Math.min(durationMs, elapsedMs));
  const speedRatio = 1 - clampedElapsed / durationMs;
  const speedBonus = Math.round(speedRatio * QUICK_FIRE_MAX_SPEED_BONUS);
  return QUICK_FIRE_BASE_POINTS + speedBonus;
}

/**
 * Always picks the smallest group; if several are tied, chooses one randomly.
 */
export function pickBalancedGroup(
  students: Record<string, Student>,
  randomIntFn: (maxExclusive: number) => number = (max) => Math.floor(Math.random() * max)
): PhilosophyId {
  const counts: Record<PhilosophyId, number> = {
    essentialism: 0,
    progressivism: 0,
    reconstructionism: 0,
    existentialism: 0,
    constructivism: 0,
  };

  for (const s of Object.values(students)) {
    counts[s.groupId] = (counts[s.groupId] ?? 0) + 1;
  }

  let minCount = Infinity;
  let tied: PhilosophyId[] = [];
  for (const id of PHILOSOPHY_ORDER) {
    if (counts[id] < minCount) {
      minCount = counts[id];
      tied = [id];
    } else if (counts[id] === minCount) {
      tied.push(id);
    }
  }

  return tied[randomIntFn(tied.length)];
}

/**
 * Re-balances existing students across all 5 groups with minimal moves
 * so group sizes differ by at most 1.
 */
export function rebalanceGroups(
  students: Record<string, Student>,
  randomIntFn: (maxExclusive: number) => number = (max) => Math.floor(Math.random() * max)
): void {
  const all = Object.values(students);
  if (all.length === 0) return;

  const baseSize = Math.floor(all.length / PHILOSOPHY_ORDER.length);
  const remainder = all.length % PHILOSOPHY_ORDER.length;

  const targetSizes: Record<PhilosophyId, number> = {} as Record<PhilosophyId, number>;
  const shuffledOrder = [...PHILOSOPHY_ORDER];
  for (let i = shuffledOrder.length - 1; i > 0; i--) {
    const j = randomIntFn(i + 1);
    [shuffledOrder[i], shuffledOrder[j]] = [shuffledOrder[j], shuffledOrder[i]];
  }
  shuffledOrder.forEach((id, idx) => {
    targetSizes[id] = baseSize + (idx < remainder ? 1 : 0);
  });

  const byGroup: Record<PhilosophyId, Student[]> = {
    essentialism: [],
    progressivism: [],
    reconstructionism: [],
    existentialism: [],
    constructivism: [],
  };
  for (const s of all) {
    byGroup[s.groupId].push(s);
  }

  const surplus: Student[] = [];
  for (const id of PHILOSOPHY_ORDER) {
    while (byGroup[id].length > targetSizes[id]) {
      const idx = randomIntFn(byGroup[id].length);
      const [moved] = byGroup[id].splice(idx, 1);
      surplus.push(moved);
    }
  }

  for (const id of PHILOSOPHY_ORDER) {
    while (byGroup[id].length < targetSizes[id] && surplus.length > 0) {
      const student = surplus.pop()!;
      student.groupId = id;
      byGroup[id].push(student);
    }
  }
}

export function getManagementModelForTag(tag: RuleTag): ManagementModelId {
  switch (tag) {
    case 'teacher_sets':
      return 'interventionist';
    case 'we_set_together':
      return 'interactionalist';
    case 'students_decide':
      return 'non_interventionist';
  }
}

export function computeRemainingMs(timer: TimerState, serverNowMs: number): number {
  if (timer.status === 'ended') return 0;
  if (timer.status === 'running' && timer.endsAtServerMs !== null) {
    return Math.max(0, timer.endsAtServerMs - serverNowMs);
  }
  return Math.max(0, timer.remainingMsAtPause);
}

export function createInitialRoomState(
  code: string,
  nowMs: number = Date.now(),
  expectedStudents: number = DEFAULT_EXPECTED_STUDENTS
): RoomState {
  const groups = {} as RoomState['groups'];
  for (const id of PHILOSOPHY_ORDER) {
    groups[id] = {
      groupId: id,
      writerOverrides: {},
      scenarioMoveId: null,
      scenarioResponse: '',
      scenarioAuthors: [],
      whoDecidesStance: null,
      rules: [],
      risk: '',
      quickFireScore: 0,
    };
  }

  return {
    code,
    createdAt: nowMs,
    expectedStudents,
    started: false,
    sessionEnded: false,
    stage: 'read',
    sessionPaused: false,
    timer: {
      status: 'idle',
      durationMs: SESSION_TOTAL_DURATION_MS,
      remainingMsAtPause: SESSION_TOTAL_DURATION_MS,
      endsAtServerMs: null,
    },
    students: {},
    groups,
    ideas: {},
    proposals: {},
    quickFire: {
      active: false,
      questionIndex: 0,
      startedAtServerMs: null,
      durationMs: QUICK_FIRE_DURATION_MS,
      revealed: false,
      answers: {},
    },
    activePresenterGroupId: 'essentialism',
    ratings: {},
    exitTickets: {},
    reactionCounts: {
      clap: 0,
      idea: 0,
      question: 0,
    },
  };
}
