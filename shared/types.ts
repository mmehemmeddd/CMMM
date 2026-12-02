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

export type EntryVote = 'quiet' | 'buzzing';

export type ReactionType = 'clap' | 'idea' | 'question';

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
  cardsFlippedCount: number;
  entryVote: EntryVote | null;
  score: number;
  exitTicketSubmitted: boolean;
}

export interface RuleItem {
  id: string;
  text: string;
  tag: RuleTag;
  isInterpretationExample?: boolean;
  authorName?: string;
}

export interface GroupIdea {
  id: string; // `${stageId}:${studentId}`
  stageId: 'decide' | 'build';
  groupId: PhilosophyId;
  studentId: string;
  authorName: string;
  text: string;
  shared: boolean;
  upvotes: string[];
  downvotes: string[];
  updatedAt: number;
}

export interface GroupProposal {
  id: string;
  stageId: 'decide' | 'build';
  groupId: PhilosophyId;
  authorId: string;
  authorName: string;
  kind: 'move' | 'stance' | 'rule' | 'risk';
  text: string;
  tag?: RuleTag;
  upvotes: string[];
  downvotes: string[];
  accepted: boolean;
  createdAt: number;
}

export interface GroupWorkspace {
  groupId: PhilosophyId;
  writerOverrides: Partial<Record<'decide' | 'build', string>>;
  scenarioMoveId: string | null;
  scenarioResponse: string;
  scenarioAuthors: string[];
  whoDecidesStance: RuleTag | null;
  rules: RuleItem[];
  risk: string;
  riskAuthorName?: string;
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
  note: string;
  updatedAt: number;
}

export interface ExitTicketEntry {
  studentId: string;
  studentName: string;
  groupId: PhilosophyId;
  mix: Record<PhilosophyId, number>;
  prompts: [string, string, string];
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
  ideas: Record<string, GroupIdea>;
  proposals: Record<string, GroupProposal>;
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
