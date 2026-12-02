export type PhilosophyId =
  | 'essentialism'
  | 'progressivism'
  | 'reconstructionism'
  | 'existentialism'
  | 'constructivism';

export type ManagementModelId =
  | 'interventionist'
  | 'interactionalist'
  | 'non_interventionist';

export type RuleTag = 'teacher_sets' | 'we_set_together' | 'students_decide';

export type StageId = 'read' | 'decide' | 'build' | 'share' | 'exit';

export type ReactionType = 'clap' | 'idea' | 'question';

export type CardCheckStatus = 'got_it' | 'unsure';

export interface TimerState {
  status: 'idle' | 'running' | 'paused' | 'ended';
  durationMs: number;
  remainingMsAtPause: number;
  endsAtServerMs: number | null;
}

export interface Student {
  id: string;
  name: string;
  groupId: PhilosophyId;
  joinedAt: number;
  joinedLate: boolean;
  connected: boolean;
  disconnectedAt: number | null;
  // Step 1: Read (3 cards)
  cardChecks: Record<string, CardCheckStatus>;
  // Step 2: Decide
  decideMoveChoice: string | null;
  decideDialChoice: RuleTag | null;
  decideMistakeChoice: string | null;
  // Step 3: Build (pick 3 of 8, tag each, pick 1 of 4 risks)
  buildRuleChoices: string[];
  buildRuleTagVotes: Record<string, RuleTag>;
  buildRiskChoice: string | null;
  // Bonus quick-fire score
  score: number;
  // Step 5: Exit ticket
  exitTicketSubmitted: boolean;
  // Optional short note per step (max 80 chars) & per-tap timestamps
  stepNotes: Partial<Record<StageId, { text: string; updatedAt: number }>>;
  answerTimestamps: Record<string, number>;
}

export interface GroupTieBreakers {
  decideMove?: string;
  decideDial?: RuleTag;
  decideMistake?: string;
  buildRisk?: string;
  buildRuleTags?: Record<string, RuleTag>;
}

export interface GroupWorkspace {
  groupId: PhilosophyId;
  tieBreakers: GroupTieBreakers;
  quickFireScore: number;
}

export interface QuickFireAnswer {
  studentId: string;
  groupId: PhilosophyId;
  choice: PhilosophyId;
  answeredAtServerMs: number;
  pointsAwarded: number;
  correct: boolean;
}

export interface QuickFireState {
  active: boolean;
  questionIndex: number;
  startedAtServerMs: number | null;
  durationMs: number;
  revealed: boolean;
  answers: Record<string, QuickFireAnswer>;
}

export interface PresentationRating {
  studentId: string;
  studentName: string;
  fromGroupId: PhilosophyId;
  targetGroupId: PhilosophyId;
  stars: number;
  reaction?: ReactionType;
  updatedAt: number;
}

export interface ExitTicketEntry {
  studentId: string;
  studentName: string;
  groupId: PhilosophyId;
  mix: Record<PhilosophyId, number>;
  answers: [string, string, string];
  submittedAt: number;
}

export interface ReactionEvent {
  id: string;
  type: ReactionType;
  studentName: string;
  groupId: PhilosophyId;
  createdAt: number;
}

export interface RoomState {
  code: string;
  createdAt: number;
  expectedStudents: number;
  started: boolean;
  sessionEnded: boolean;
  stage: StageId;
  sessionPaused: boolean;
  timer: TimerState;
  students: Record<string, Student>;
  groups: Record<PhilosophyId, GroupWorkspace>;
  quickFire: QuickFireState;
  activePresenterGroupId: PhilosophyId | null;
  ratings: Record<string, PresentationRating>;
  exitTickets: Record<string, ExitTicketEntry>;
  reactionCounts: Record<ReactionType, number>;
}

export interface ClientActionEnvelope {
  actionId: string;
  type: string;
  payload?: Record<string, unknown>;
  clientTimestamp?: number;
}
