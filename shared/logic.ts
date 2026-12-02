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

export const STAGE_ORDER: StageId[] = [
  'lobby',
  'move',
  'entry',
  'read',
  'decide',
  'build',
  'share',
  'exit',
];

export interface PhilosophyTheme {
  id: PhilosophyId;
  groupNumber: number;
  hex: string;
  hexLight: string;
  hexDark: string;
  badgeBg: string;
  badgeText: string;
  ringClass: string;
  bgClass: string;
  borderClass: string;
  model: ManagementModelId;
}

export const PHILOSOPHY_THEMES: Record<PhilosophyId, PhilosophyTheme> = {
  essentialism: {
    id: 'essentialism',
    groupNumber: 1,
    hex: '#2563EB',
    hexLight: '#DBEAFE',
    hexDark: '#1E3A8A',
    badgeBg: 'bg-blue-500/15',
    badgeText: 'text-blue-600 dark:text-blue-300',
    ringClass: 'ring-blue-500',
    bgClass: 'bg-blue-600',
    borderClass: 'border-blue-500',
    model: 'interventionist',
  },
  progressivism: {
    id: 'progressivism',
    groupNumber: 2,
    hex: '#059669',
    hexLight: '#D1FAE5',
    hexDark: '#064E3B',
    badgeBg: 'bg-emerald-500/15',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    ringClass: 'ring-emerald-500',
    bgClass: 'bg-emerald-600',
    borderClass: 'border-emerald-500',
    model: 'interactionalist',
  },
  reconstructionism: {
    id: 'reconstructionism',
    groupNumber: 3,
    hex: '#D97706',
    hexLight: '#FEF3C7',
    hexDark: '#78350F',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-700 dark:text-amber-300',
    ringClass: 'ring-amber-500',
    bgClass: 'bg-amber-600',
    borderClass: 'border-amber-500',
    model: 'interactionalist',
  },
  existentialism: {
    id: 'existentialism',
    groupNumber: 4,
    hex: '#E11D48',
    hexLight: '#FFE4E6',
    hexDark: '#881337',
    badgeBg: 'bg-rose-500/15',
    badgeText: 'text-rose-700 dark:text-rose-300',
    ringClass: 'ring-rose-500',
    bgClass: 'bg-rose-600',
    borderClass: 'border-rose-500',
    model: 'non_interventionist',
  },
  constructivism: {
    id: 'constructivism',
    groupNumber: 5,
    hex: '#7C3AED',
    hexLight: '#EDE9FE',
    hexDark: '#4C1D95',
    badgeBg: 'bg-violet-500/15',
    badgeText: 'text-violet-700 dark:text-violet-300',
    ringClass: 'ring-violet-500',
    bgClass: 'bg-violet-600',
    borderClass: 'border-violet-500',
    model: 'interactionalist',
  },
};

export const STAGE_DEFAULT_DURATION_MS: Record<StageId, number> = {
  lobby: 120_000,
  move: 90_000, // 90-second Move to your group countdown
  entry: 90_000,
  read: 240_000,
  decide: 240_000,
  build: 300_000,
  share: 60_000, // 1 minute per presenting group
  exit: 180_000,
};

export const QUICK_FIRE_DURATION_MS = 10_000;
export const QUICK_FIRE_BASE_POINTS = 100;
export const QUICK_FIRE_MAX_SPEED_BONUS = 25;
export const REACTION_COOLDOWN_MS = 2_000;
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

export function isGroupReady(
  students: Record<string, Student>,
  groupId: PhilosophyId
): boolean {
  const members = getGroupMembers(students, groupId);
  return members.length > 0 && members.every((m) => m.arrivedInGroup);
}

export function countReadyGroups(students: Record<string, Student>): number {
  return PHILOSOPHY_ORDER.filter((id) => isGroupReady(students, id)).length;
}

/**
 * Deterministic rotating Writer per stage: rotates through ordered group members.
 */
export function getGroupWriterId(
  students: Record<string, Student>,
  groupId: PhilosophyId,
  stage: StageId
): string | null {
  const members = getGroupMembers(students, groupId);
  if (members.length === 0) return null;
  const idx = Math.max(0, getStageIndex(stage));
  return members[idx % members.length].id;
}

/**
 * Computes points for a Quick-Fire answer.
 * Accuracy provides 100 base points; speed adds at most 25 bonus points
 * so speed acts as a tie-breaker and cannot dominate accuracy.
 */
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
 * Assigns a joining student randomly among whichever of the 5 groups
 * currently have the fewest members (keeps all 5 groups balanced).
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
    if (s.groupId) {
      counts[s.groupId] = (counts[s.groupId] ?? 0) + 1;
    }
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
 * Fisher-Yates shuffle + round-robin distribution across the 5 groups.
 * Ensures group sizes differ by at most 1 (25 students -> 5 per group).
 */
export function assignRandomBalancedGroups(
  students: Record<string, Student>,
  randomIntFn: (maxExclusive: number) => number = (max) => Math.floor(Math.random() * max)
): void {
  const list = Object.values(students);
  for (let i = list.length - 1; i > 0; i--) {
    const j = randomIntFn(i + 1);
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }

  for (let i = 0; i < list.length; i++) {
    list[i].groupId = PHILOSOPHY_ORDER[i % PHILOSOPHY_ORDER.length];
    list[i].arrivedInGroup = false;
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
    stage: 'lobby',
    unlockedStage: 'lobby',
    groupsDrawn: false,
    redrawCount: 0,
    revealTriggeredAt: null,
    timer: {
      status: 'idle',
      durationMs: STAGE_DEFAULT_DURATION_MS.lobby,
      remainingMsAtPause: STAGE_DEFAULT_DURATION_MS.lobby,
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
