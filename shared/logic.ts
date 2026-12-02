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

export const STAGE_DEFAULT_DURATION_MS: Record<StageId, number> = {
  read: 120_000,   // 2 min
  decide: 120_000, // 2 min
  build: 180_000,  // 3 min
  share: 180_000,  // 3 min
  exit: 60_000,    // 1 min
};

export const QUICK_FIRE_DURATION_MS = 10_000;
export const QUICK_FIRE_BASE_POINTS = 100;
export const QUICK_FIRE_MAX_SPEED_BONUS = 25;
export const REACTION_COOLDOWN_MS = 2_000;
export const DEFAULT_EXPECTED_STUDENTS = 25;

export function getStageIndex(stage: StageId): number {
  return STAGE_ORDER.indexOf(stage);
}

export function getNextStage(stage: StageId): StageId | null {
  const idx = getStageIndex(stage);
  return idx >= 0 && idx < STAGE_ORDER.length - 1 ? STAGE_ORDER[idx + 1] : null;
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

/**
 * Picks a deterministic member in the group to serve as one-tap tie-breaker.
 * Prefers online members so an absent student never stalls a tie-break.
 */
export function getTieBreakerStudentId(
  room: RoomState,
  groupId: PhilosophyId,
  salt: number = 0
): string | null {
  const members = getGroupMembers(room.students, groupId);
  if (members.length === 0) return null;
  const online = members.filter((m) => m.connected);
  const pool = online.length > 0 ? online : members;
  return pool[Math.abs(salt) % pool.length].id;
}

export interface VoteTally<T extends string> {
  winner: T | null;
  counts: Record<string, number>;
  tiedOptions: T[];
  isTied: boolean;
  totalVotes: number;
}

function tallySingleChoice<T extends string>(
  choices: Array<T | null | undefined>,
  tieBreakValue?: T
): VoteTally<T> {
  const counts: Record<string, number> = {};
  let totalVotes = 0;

  for (const choice of choices) {
    if (!choice) continue;
    counts[choice] = (counts[choice] ?? 0) + 1;
    totalVotes += 1;
  }

  let maxVotes = 0;
  let tiedOptions: T[] = [];
  for (const [opt, count] of Object.entries(counts)) {
    if (count > maxVotes) {
      maxVotes = count;
      tiedOptions = [opt as T];
    } else if (count === maxVotes) {
      tiedOptions.push(opt as T);
    }
  }

  if (tiedOptions.length === 0) {
    return { winner: null, counts, tiedOptions: [], isTied: false, totalVotes: 0 };
  }

  if (tiedOptions.length === 1) {
    return { winner: tiedOptions[0], counts, tiedOptions, isTied: false, totalVotes };
  }

  if (tieBreakValue && tiedOptions.includes(tieBreakValue)) {
    return { winner: tieBreakValue, counts, tiedOptions, isTied: false, totalVotes };
  }

  return {
    winner: tiedOptions[0],
    counts,
    tiedOptions,
    isTied: true,
    totalVotes,
  };
}

export function getGroupDecideMoveTally(room: RoomState, groupId: PhilosophyId): VoteTally<string> {
  const members = getGroupMembers(room.students, groupId);
  return tallySingleChoice(
    members.map((m) => m.decideMoveChoice),
    room.groups[groupId]?.tieBreakers?.decideMove
  );
}

export function getGroupDecideDialTally(room: RoomState, groupId: PhilosophyId): VoteTally<RuleTag> {
  const members = getGroupMembers(room.students, groupId);
  return tallySingleChoice(
    members.map((m) => m.decideDialChoice),
    room.groups[groupId]?.tieBreakers?.decideDial
  );
}

export function getGroupDecideMistakeTally(room: RoomState, groupId: PhilosophyId): VoteTally<string> {
  const members = getGroupMembers(room.students, groupId);
  return tallySingleChoice(
    members.map((m) => m.decideMistakeChoice),
    room.groups[groupId]?.tieBreakers?.decideMistake
  );
}

export function getGroupBuildRulesSummary(room: RoomState, groupId: PhilosophyId): {
  topRules: string[];
  counts: Record<string, number>;
  totalVoters: number;
} {
  const members = getGroupMembers(room.students, groupId);
  const counts: Record<string, number> = {};
  let totalVoters = 0;

  for (const m of members) {
    if (m.buildRuleChoices.length > 0) totalVoters += 1;
    for (const ruleId of m.buildRuleChoices) {
      counts[ruleId] = (counts[ruleId] ?? 0) + 1;
    }
  }

  const topRules = Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([id]) => id);

  return { topRules, counts, totalVoters };
}

export function getGroupRuleTagTally(
  room: RoomState,
  groupId: PhilosophyId,
  ruleId: string,
  defaultTag: RuleTag = 'we_set_together'
): VoteTally<RuleTag> {
  const members = getGroupMembers(room.students, groupId);
  const res = tallySingleChoice(
    members.map((m) => m.buildRuleTagVotes[ruleId]),
    room.groups[groupId]?.tieBreakers?.buildRuleTags?.[ruleId]
  );
  if (!res.winner) {
    return { ...res, winner: defaultTag };
  }
  return res;
}

export function getGroupBuildRiskTally(room: RoomState, groupId: PhilosophyId): VoteTally<string> {
  const members = getGroupMembers(room.students, groupId);
  return tallySingleChoice(
    members.map((m) => m.buildRiskChoice),
    room.groups[groupId]?.tieBreakers?.buildRisk
  );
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
  const readDone = members.some((m) => Object.keys(m.cardChecks).length >= 3);
  const decideDone =
    Boolean(getGroupDecideMoveTally(room, groupId).winner) &&
    Boolean(getGroupDecideDialTally(room, groupId).winner);
  const rulesSummary = getGroupBuildRulesSummary(room, groupId);
  const riskTally = getGroupBuildRiskTally(room, groupId);
  const buildDone = rulesSummary.topRules.length >= 3 && Boolean(riskTally.winner);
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
      tieBreakers: {},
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
      durationMs: STAGE_DEFAULT_DURATION_MS.read,
      remainingMsAtPause: STAGE_DEFAULT_DURATION_MS.read,
      endsAtServerMs: null,
    },
    students: {},
    groups,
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
