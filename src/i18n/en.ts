import type {
  ManagementModelId,
  PhilosophyId,
  RuleTag,
  StageId,
} from '../../shared/types';

export interface KnowledgeCardData {
  id: string;
  emoji: string;
  title: string;
  line1: string;
  line2: string;
  isInterpretationExample?: boolean;
}

export interface DecideMoveOption {
  id: string;
  emoji: string;
  label: string;
  matchesPhilosophy: PhilosophyId;
  feedback: string;
  isInterpretationExample: true;
}

export interface ReadyRuleOption {
  id: string;
  emoji: string;
  text: string;
  defaultTag: RuleTag;
  isInterpretationExample: true;
}

export interface ReadyRiskOption {
  id: string;
  emoji: string;
  label: string;
  hint: string;
}

export interface ExitChoiceQuestion {
  id: string;
  question: string;
  example: string;
  options: Array<{ id: string; emoji: string; label: string }>;
}

export interface QuickFireQuestion {
  id: string;
  quote: string;
  answer: PhilosophyId;
  clue: string;
}

export const en = {
  app: {
    name: 'Philosophy Lab',
    subtitle: 'Classroom Management Game',
    attribution:
      'Topic source: Beasley & Haulmark, Introduction to Education (BETA), ch. 9 · Management models: Krause, Bochner & Duchesne',
    interpretationBadge: 'Our own interpretation',
    interpretationNotice:
      'All classroom examples and ready-made choices are our own interpretation.',
    offlineBanner: 'Offline — taps saved locally and will sync automatically.',
    syncingBanner: 'Back online! Syncing…',
    syncedToast: 'All taps synced!',
    installButton: 'Install',
    darkMode: 'Dark mode',
    lightMode: 'Light mode',
    connected: 'Live',
    reconnecting: 'Syncing…',
    offline: 'Offline',
  },

  landing: {
    headline: '5 Classrooms. 1 Game.',
    tagline: 'Enter your name to join a team.',
    studentCardTitle: 'Join Class',
    displayNameLabel: 'Your first name / nickname',
    displayNamePlaceholder: 'e.g. Leyla',
    joinButton: 'Join Live Class',
    liveRoomReady: 'Class is live',
    noLiveClassRightNow: 'No live class right now.',
    teacherCardTitle: 'Teacher / Host',
    createRoomButton: 'Create New Room',
    errorMissingName: 'Please type your name.',
    errorNameTaken: 'Name taken. Try a small addition (e.g. "Leyla M.").',
    errorRoomNotFound: 'Room not found.',
    errorNetwork: 'No connection. Check Wi-Fi.',
  },

  helpSheet: {
    title: 'How This Game Works',
    close: 'Close',
    steps: [
      '1. Read (2 min): Flip 3 short cards and tap "Got it" or "Not sure".',
      '2. Decide (2 min): Tap the teacher’s first move and who decides.',
      '3. Build (3 min): Pick 3 rules, tag each one, and pick 1 risk.',
      '4. Share (3 min): Show your group card, rate others 1–5 ⭐, and send an emoji.',
      '5. Exit (1 min): Move the 5 sliders and answer 3 quick tap questions.',
    ],
  },

  stages: {
    read: { num: '1', short: 'Read', title: 'Read Cards', instruction: 'Flip all 3 cards and tap Got it or Not sure.' },
    decide: { num: '2', short: 'Decide', title: 'Decide Move', instruction: 'Tap the first move and who decides.' },
    build: { num: '3', short: 'Build', title: 'Build Rules', instruction: 'Pick 3 rules, tag each, and pick 1 risk.' },
    share: { num: '4', short: 'Share', title: 'Share & Rate', instruction: 'Show your card, tap 1–5 stars, and react.' },
    exit: { num: '5', short: 'Exit', title: 'Exit Ticket', instruction: 'Set your 5 sliders and tap 3 quick answers.' },
  } as Record<StageId, { num: string; short: string; title: string; instruction: string }>,

  timer: {
    idle: 'Ready',
    running: 'Live',
    paused: 'Paused',
    ended: 'Done',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    addMinute: '+1 min',
    endEarly: 'End',
    reset: 'Reset',
  },

  models: {
    interventionist: {
      name: 'Interventionist',
      citation: 'Krause, Bochner & Duchesne',
      summary: 'Teacher sets clear rules and steps in fast.',
      dialLabel: 'Teacher decides',
    },
    interactionalist: {
      name: 'Interactionalist',
      citation: 'Krause, Bochner & Duchesne',
      summary: 'Teacher and students make rules together.',
      dialLabel: 'Decide together',
    },
    non_interventionist: {
      name: 'Non-interventionist',
      citation: 'Krause, Bochner & Duchesne',
      summary: 'Students lead with choice and self-control.',
      dialLabel: 'Students decide',
    },
  } as Record<ManagementModelId, { name: string; citation: string; summary: string; dialLabel: string }>,

  ruleTags: {
    teacher_sets: 'Teacher sets',
    we_set_together: 'We set together',
    students_decide: 'Students decide',
  } as Record<RuleTag, string>,

  philosophies: {
    essentialism: {
      id: 'essentialism' as PhilosophyId,
      name: 'Essentialism',
      subtitle: 'with Perennialism',
      shortName: 'Essentialism',
      tagline: 'Core skills, clear rules, teacher leads.',
      cards: [
        {
          id: 'ess-1',
          emoji: '📚',
          title: 'Core Belief',
          line1: 'Teach key facts and basic skills first.',
          line2: 'Keep timeless ideas at the center (Perennialism).',
        },
        {
          id: 'ess-2',
          emoji: '🧭',
          title: 'What the Teacher Does',
          line1: 'Sets clear rules and daily routines (Interventionist).',
          line2: 'Redirects noise fast to save study time.',
        },
        {
          id: 'ess-3',
          emoji: '🪑',
          title: 'Classroom Look',
          line1: 'Students enter quietly for a 5-min board quiz.',
          line2: 'Hands go up before anyone speaks.',
          isInterpretationExample: true,
        },
      ] as KnowledgeCardData[],
    },

    progressivism: {
      id: 'progressivism' as PhilosophyId,
      name: 'Progressivism',
      subtitle: 'Learning by Doing',
      shortName: 'Progressivism',
      tagline: 'Projects, problem solving, rules made together.',
      cards: [
        {
          id: 'pro-1',
          emoji: '🛠️',
          title: 'Core Belief',
          line1: 'Students learn best by doing real projects.',
          line2: 'Curiosity and teamwork drive the lesson.',
        },
        {
          id: 'pro-2',
          emoji: '🤝',
          title: 'What the Teacher Does',
          line1: 'Guides teams like a coach (Interactionalist).',
          line2: 'Makes group rules together with the class.',
        },
        {
          id: 'pro-3',
          emoji: '🔬',
          title: 'Classroom Look',
          line1: 'Tables work on a local water project.',
          line2: 'A shared chime brings the room back.',
          isInterpretationExample: true,
        },
      ] as KnowledgeCardData[],
    },

    reconstructionism: {
      id: 'reconstructionism' as PhilosophyId,
      name: 'Social Reconstructionism',
      subtitle: 'Justice & Debate',
      shortName: 'Reconstructionism',
      tagline: 'Real social issues, fair debate, shared care.',
      cards: [
        {
          id: 'rec-1',
          emoji: '🌍',
          title: 'Core Belief',
          line1: 'School helps students fix real social problems.',
          line2: 'Fairness and civic voice come first.',
        },
        {
          id: 'rec-2',
          emoji: '⚖️',
          title: 'What the Teacher Does',
          line1: 'Protects fair speaking turns (Interactionalist).',
          line2: 'Uses clear debate rules and shared care.',
        },
        {
          id: 'rec-3',
          emoji: '🗣️',
          title: 'Classroom Look',
          line1: 'Each student holds two talking tokens.',
          line2: 'Loud speakers pause so quiet voices speak.',
          isInterpretationExample: true,
        },
      ] as KnowledgeCardData[],
    },

    existentialism: {
      id: 'existentialism' as PhilosophyId,
      name: 'Existentialism',
      subtitle: 'Choice & Self-Control',
      shortName: 'Existentialism',
      tagline: 'Personal choice, calm dialogue, self-control.',
      cards: [
        {
          id: 'exi-1',
          emoji: '🎨',
          title: 'Core Belief',
          line1: 'Students find meaning through personal choice.',
          line2: 'Freedom grows with self-reflection.',
        },
        {
          id: 'exi-2',
          emoji: '💬',
          title: 'What the Teacher Does',
          line1: 'Steps back from strict control (Non-interventionist).',
          line2: 'Talks privately and trusts self-control.',
        },
        {
          id: 'exi-3',
          emoji: '✍️',
          title: 'Classroom Look',
          line1: 'Students choose essay, video, or model.',
          line2: 'If distracted, teacher asks: "How will you reset?"',
          isInterpretationExample: true,
        },
      ] as KnowledgeCardData[],
    },

    constructivism: {
      id: 'constructivism' as PhilosophyId,
      name: 'Constructivism',
      subtitle: 'Piaget & Vygotsky',
      shortName: 'Constructivism',
      tagline: 'Piaget (schema), Vygotsky (ZPD): Wait, Ask, Hint, Step back.',
      cards: [
        {
          id: 'con-1',
          emoji: '🧠',
          title: 'Core Belief',
          line1: 'Brains fit or reshape ideas (Piaget: assimilation, accommodation).',
          line2: 'Growth happens inside the ZPD (Vygotsky).',
        },
        {
          id: 'con-2',
          emoji: '🪜',
          title: 'What the Teacher Does',
          line1: 'Scaffolds in 4 moves: Wait, Ask, Hint, Step back.',
          line2: 'Protects think-time together (Interactionalist).',
        },
        {
          id: 'con-3',
          emoji: '⏳',
          title: 'Classroom Look',
          line1: 'Teacher holds 5 silent seconds before answers.',
          line2: 'Pairs compare thinking before sharing out.',
          isInterpretationExample: true,
        },
      ] as KnowledgeCardData[],
    },
  },

  revealOverlay: {
    hi: 'Hi',
    youAreIn: 'You are in Group',
    continueNow: 'Go!',
  },

  lobby: {
    waitingTitle: 'Waiting for teacher to start…',
    joinedSuffix: 'joined',
    teammatesHeading: 'Your Team',
  },

  studentShell: {
    stepOf: 'Step',
    of5: 'of 5',
    groupLabel: 'Group',
    lateJoinBanner: 'You joined late — here is the live step.',
    pausedBanner: 'Paused by teacher — keep tapping!',
    endedBanner: 'Time is up — finish your Exit Ticket!',
    nextButton: 'Next',
    breakTie: 'Tie! Tap winner:',
    votesLabel: 'votes',
  },

  readStage: {
    gotIt: 'Got it',
    notSure: 'Not sure',
    exampleLine: 'Example: Flip a card, then tap Got it 👍 or Not sure 🤔.',
    nextButton: 'Next → Decide',
  },

  decideStage: {
    scenarioText:
      'Students keep calling out without raising hands. Half the lesson is left. What does the teacher do first?',
    q1Title: 'Q1 · Teacher’s first move',
    q1Example: 'Example: Essentialism usually picks "Remind the rule".',
    q2Title: 'Q2 · Who decides?',
    q2Example: 'Example: Progressivism usually picks "Decide together".',
    nextButton: 'Next → Build',
  },

  decideMoveOptions: [
    {
      id: 'dm-remind',
      emoji: '✋',
      label: 'Remind the rule',
      matchesPhilosophy: 'essentialism' as PhilosophyId,
      feedback: 'Matches Essentialism (Interventionist): fast, clear rule keeps focus.',
      isInterpretationExample: true as const,
    },
    {
      id: 'dm-class',
      emoji: '🤝',
      label: 'Ask the class what to do',
      matchesPhilosophy: 'progressivism' as PhilosophyId,
      feedback: 'Matches Progressivism / Reconstructionism (Interactionalist): shared norms.',
      isInterpretationExample: true as const,
    },
    {
      id: 'dm-cause',
      emoji: '💬',
      label: 'Ask about the cause',
      matchesPhilosophy: 'existentialism' as PhilosophyId,
      feedback: 'Matches Existentialism (Non-interventionist): calm reflection & choice.',
      isInterpretationExample: true as const,
    },
    {
      id: 'dm-hint',
      emoji: '⏳',
      label: 'Give a small hint, then step back',
      matchesPhilosophy: 'constructivism' as PhilosophyId,
      feedback: 'Matches Constructivism (Interactionalist): Wait, Ask, Hint, Step back.',
      isInterpretationExample: true as const,
    },
  ] as DecideMoveOption[],

  buildStage: {
    q1Title: 'Pick 3 classroom rules',
    q1Example: 'Example: Tap up to 3 cards. Top 3 team votes win!',
    selectedSuffix: 'of 3 picked',
    q2Title: 'Tag your 3 group rules',
    q2Example: 'Example: Tap who sets each rule (Teacher / Together / Students).',
    q3Title: 'Pick 1 risk',
    q3Example: 'Example: Strict rules risk "Too slow" or "Shy students stay silent".',
    nextToTag: 'Next → Tag Rules',
    nextToRisk: 'Next → Pick 1 Risk',
    nextToShare: 'Next → Share',
    bonusButton: '🎮 Bonus Mini-Games',
    hideBonus: 'Hide Bonus Games',
  },

  readyRules: [
    { id: 'rr-1', emoji: '✋', text: 'Raise hand before speaking', defaultTag: 'teacher_sets' as RuleTag, isInterpretationExample: true as const },
    { id: 'rr-2', emoji: '⏳', text: 'Wait 5 silent seconds', defaultTag: 'we_set_together' as RuleTag, isInterpretationExample: true as const },
    { id: 'rr-3', emoji: '🪙', text: 'Use 2 talking tokens each', defaultTag: 'we_set_together' as RuleTag, isInterpretationExample: true as const },
    { id: 'rr-4', emoji: '🔔', text: 'Freeze on class chime', defaultTag: 'we_set_together' as RuleTag, isInterpretationExample: true as const },
    { id: 'rr-5', emoji: '🪑', text: 'Start 5-min quiz quietly', defaultTag: 'teacher_sets' as RuleTag, isInterpretationExample: true as const },
    { id: 'rr-6', emoji: '🧠', text: 'Give a hint, not the answer', defaultTag: 'we_set_together' as RuleTag, isInterpretationExample: true as const },
    { id: 'rr-7', emoji: '🎨', text: 'Choose your own study spot', defaultTag: 'students_decide' as RuleTag, isInterpretationExample: true as const },
    { id: 'rr-8', emoji: '🔄', text: 'Rotate group roles daily', defaultTag: 'we_set_together' as RuleTag, isInterpretationExample: true as const },
  ] as ReadyRuleOption[],

  readyRisks: [
    { id: 'rk-noisy', emoji: '🔊', label: 'Too noisy', hint: 'Hard for quiet students to focus.' },
    { id: 'rk-silent', emoji: '😶', label: 'Some students stay silent', hint: 'A few voices dominate.' },
    { id: 'rk-slow', emoji: '🐢', label: 'Too slow', hint: 'Less time for core content.' },
    { id: 'rk-structure', emoji: '🧱', label: 'Too little structure', hint: 'Unclear expectations.' },
  ] as ReadyRiskOption[],

  shareStage: {
    presentBadge: 'Group Present Card',
    fullScreen: 'Full Screen',
    exitFullScreen: 'Close',
    rulesTitle: 'Our 3 Rules',
    riskTitle: '1 Risk',
    rateHeading: 'Rate another group (1–5 ⭐)',
    rateExample: 'Example: Tap a group, tap stars, and tap an emoji.',
    reactHeading: 'Send 1 reaction (every 2s)',
    clap: 'Clap',
    idea: 'Idea',
    question: 'Question',
    nextButton: 'Next → Exit Ticket',
  },

  exitStage: {
    mixTitle: 'My philosophy mix',
    mixExample: 'Example: Slide higher on styles you like most.',
    submitButton: 'Finish & Save 🎉',
    savedBanner: 'Saved! Great job in Philosophy Lab.',
    nextButton: 'Next',
  },

  exitQuestions: [
    {
      id: 'eq-1',
      question: 'Students learn best when…',
      example: 'Example: Pick the one that feels most true to you.',
      options: [
        { id: 'eq1-a', emoji: '📋', label: 'Rules and routines are super clear' },
        { id: 'eq1-b', emoji: '🛠️', label: 'They solve real problems in teams' },
        { id: 'eq1-c', emoji: '🎨', label: 'They choose their own path' },
        { id: 'eq1-d', emoji: '🪜', label: 'They get hints inside their ZPD' },
      ],
    },
    {
      id: 'eq-2',
      question: 'My role as a teacher is…',
      example: 'Example: Think of yourself leading a real room.',
      options: [
        { id: 'eq2-a', emoji: '🧭', label: 'Clear leader and expert' },
        { id: 'eq2-b', emoji: '🤝', label: 'Partner and facilitator' },
        { id: 'eq2-c', emoji: '🌍', label: 'Fair debate moderator' },
        { id: 'eq2-d', emoji: '💬', label: 'Calm listener and guide' },
      ],
    },
    {
      id: 'eq-3',
      question: 'When there is noise, I will first…',
      example: 'Example: Your first 5-second reaction.',
      options: [
        { id: 'eq3-a', emoji: '✋', label: 'Remind the rule firmly' },
        { id: 'eq3-b', emoji: '🔔', label: 'Use a shared class signal' },
        { id: 'eq3-c', emoji: '⏳', label: 'Wait silently for focus' },
        { id: 'eq3-d', emoji: '💬', label: 'Check in privately' },
      ],
    },
  ] as ExitChoiceQuestion[],

  quickFire: {
    title: 'Who Is Speaking?',
    subtitle: 'Tap the philosophy in 10s!',
    waitingForHost: 'Teacher launches the next 10s quote.',
    launchQuestion: 'Launch Quote',
    nextQuestion: 'Next Quote',
    revealAnswer: 'Reveal',
    questionProgress: 'Quote',
    secondsLeft: 's',
    timeUp: 'Time up!',
    answered: 'Locked!',
    correctToast: 'Nice!',
    wrongToast: 'Close!',
    pointsLabel: 'pts',
    leaderboardTitle: 'Group Leaderboard',
    speedCapNote: '100 accuracy + max 25 speed pts',
  },

  quickFireQuestions: [
    {
      id: 'qf-1',
      quote: '"Core facts first. Hands up—no shouting out."',
      answer: 'essentialism' as PhilosophyId,
      clue: 'Teacher-led + clear rules.',
    },
    {
      id: 'qf-2',
      quote: '"Let’s fix our workshop rules together for this project."',
      answer: 'progressivism' as PhilosophyId,
      clue: 'Projects + rules made together.',
    },
    {
      id: 'qf-3',
      quote: '"Pass the talking token so quiet voices lead the debate."',
      answer: 'reconstructionism' as PhilosophyId,
      clue: 'Debate rules + shared care.',
    },
    {
      id: 'qf-4',
      quote: '"Choose your topic and take 1 minute to reflect."',
      answer: 'existentialism' as PhilosophyId,
      clue: 'Choice + self-control.',
    },
    {
      id: 'qf-5',
      quote: '"Wait 5 seconds, ask a question, give 1 hint, step back."',
      answer: 'constructivism' as PhilosophyId,
      clue: 'Scaffolding + ZPD.',
    },
  ] as QuickFireQuestion[],

  teacher: {
    dashboardTitle: 'Teacher Deck',
    projectorMode: 'Projector',
    exitProjector: 'Controls',
    resultsMode: 'Live Results',
    roomCodeLabel: 'Room',
    copyJoinLink: 'Copy Link',
    copiedLink: 'Copied!',
    startGroupWork: 'Start Group Work',
    skipStep: 'Skip Step',
    endSession: 'End Session',
    pauseSession: 'Pause',
    resumeSession: 'Resume',
    rebalanceGroups: 'Re-balance',
    addLatePlaceholder: 'Late student name…',
    addLateButton: 'Add',
    exportCsv: 'Export CSV',
    resetAll: 'New Room',
    joinedLabel: 'joined',
    quickFireControls: 'Bonus Quick-Fire',
  },
} as const;

export type TranslationSchema = typeof en;
