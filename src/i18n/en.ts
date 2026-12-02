import type {
  ManagementModelId,
  PhilosophyId,
  RuleTag,
  StageId,
} from '../../shared/types';

export interface KnowledgeCardData {
  id: string;
  badge: string;
  title: string;
  body: string;
  takeaway: string;
  isInterpretationExample?: boolean;
}

export interface SuggestedRuleData {
  id: string;
  text: string;
  defaultTag: RuleTag;
  isInterpretationExample: true;
}

export interface WhichMoveOption {
  id: string;
  moveText: string;
  matchesPhilosophy: PhilosophyId;
  explanation: string;
  isInterpretationExample: true;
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
    subtitle: 'How Philosophy Shapes the Classroom',
    attribution:
      'Topic source: Beasley & Haulmark, Introduction to Education (BETA), ch. 9 · Management models: Krause, Bochner & Duchesne',
    interpretationBadge: 'Our own interpretation',
    interpretationNotice:
      'All concrete classroom examples & suggested moves are our own interpretation of the chapter.',
    offlineBanner: 'Connection dropped — your inputs are saved locally and will sync automatically.',
    syncingBanner: 'Back online! Syncing your saved inputs...',
    syncedToast: 'All saved work synced!',
    installTitle: 'Install Philosophy Lab',
    installBody: 'Add to your home screen for fast, full-screen classroom play.',
    installButton: 'Install App',
    dismiss: 'Not now',
    darkMode: 'Dark mode',
    lightMode: 'Light mode',
    connected: 'Live',
    reconnecting: 'Reconnecting…',
    offline: 'Offline',
    languageNote: 'EN (i18n ready for AZ)',
  },

  landing: {
    headline: 'Step inside 5 classrooms.',
    tagline:
      'Explore how educational philosophy transforms rules, teacher moves, and student freedom in real time.',
    studentCardTitle: 'Join as Student',
    studentCardDesc: 'Just type your name—you will be randomly placed into one of 5 philosophy groups.',
    roomCodeLabel: '4-Letter Room Code',
    roomCodePlaceholder: 'ABCD',
    displayNameLabel: 'Your First Name / Nickname',
    displayNamePlaceholder: 'e.g. Leyla',
    joinButton: 'Join Live Class',
    liveRoomReady: 'Classroom is live — just type your name to jump in!',
    waitingRoomOpen: 'Waiting for your teacher to open the classroom…',
    teacherCardTitle: 'Host as Teacher / Presenter',
    teacherCardDesc: 'Open the live classroom, project the QR/link, and unlock each stage live.',
    createRoomButton: 'Open Live Classroom',
    resumeRoomButton: 'Resume Host Room',
    resumeStudentButton: 'Rejoin Room',
    errorInvalidCode: 'Please enter a valid 4-letter room code.',
    errorMissingName: 'Please enter your display name.',
    errorRoomNotFound: 'Room not found. Ask your teacher to open the live classroom first.',
    errorNoActiveRoom: 'No classroom is open yet. Ask your teacher to press "Open Live Classroom" first!',
    errorNetwork: 'Could not reach server. Check Wi-Fi or server URL.',
  },

  stages: {
    lobby: { num: '0', short: 'Lobby', title: 'Stage 0 · Lobby', prompt: 'Enter your name and wait for the live group draw.' },
    move: { num: '0.5', short: 'Move', title: 'Stage 0.5 · Group Draw & Move', prompt: 'Find your philosophy group and tap "I\'m here"!' },
    entry: { num: '1', short: 'Entry', title: 'Stage 1 · Entry Ticket', prompt: 'Quick gut check: Quiet Room vs Buzzing Room.' },
    read: { num: '2', short: 'Read', title: 'Stage 2 · Read & Mini-Labs', prompt: 'Flip all 3 cards, spin the dial & test teacher moves.' },
    decide: { num: '3', short: 'Decide', title: 'Stage 3 · Scenario & Quick-Fire', prompt: 'Share your private idea, merge with the Writer & play Quick-Fire!' },
    build: { num: '4', short: 'Build', title: 'Stage 4 · Rule & Risk Builder', prompt: 'Share your private idea, craft 3 rules & name 1 risk.' },
    share: { num: '5', short: 'Share', title: 'Stage 5 · 1-Min Present & Rate', prompt: 'Present your card, react live & fill listening sheets.' },
    exit: { num: '6', short: 'Exit', title: 'Stage 6 · Exit Ticket', prompt: 'Mix your personal philosophy & reflect on 3 prompts.' },
  } as Record<StageId, { num: string; short: string; title: string; prompt: string }>,

  timer: {
    idle: 'Ready',
    running: 'Running',
    paused: 'Paused',
    ended: 'Time up',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    addMinute: '+1 min',
    endEarly: 'End Early',
    reset: 'Reset',
    syncedNote: 'Synced to server clock',
  },

  models: {
    interventionist: {
      name: 'Interventionist',
      citation: 'Krause, Bochner & Duchesne',
      summary: 'Teacher directs structure, sets clear rules, and steps in promptly to keep order.',
      dialLabel: 'Teacher decides',
    },
    interactionalist: {
      name: 'Interactionalist',
      citation: 'Krause, Bochner & Duchesne',
      summary: 'Teacher and students share responsibility, negotiating norms through dialogue.',
      dialLabel: 'Decide together',
    },
    non_interventionist: {
      name: 'Non-interventionist',
      citation: 'Krause, Bochner & Duchesne',
      summary: 'Students lead with high autonomy; teacher trusts self-control and uses gentle dialogue.',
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
      tagline: 'Core knowledge, teacher-led, clear rules and routines.',
      keywords: ['Core skills', 'Timeless truths', 'Clear routines', 'Teacher-led'],
      cards: [
        {
          id: 'ess-1',
          badge: 'Card 1 · Core Idea',
          title: 'Master the Essentials First',
          body: 'Essentialism focuses on foundational knowledge and disciplined skills every learner needs. Paired with Perennialism, it values enduring ideas and structured mastery over passing trends.',
          takeaway: 'Curriculum is organized, sequential, and anchored in core content.',
        },
        {
          id: 'ess-2',
          badge: 'Card 2 · Management Lens',
          title: 'Interventionist Structure',
          body: 'Because instructional time is precious, the teacher acts as the clear authority (Interventionist model). Explicit rules, predictable routines, and swift redirection prevent lost learning.',
          takeaway: 'Clear boundaries create calm focus.',
        },
        {
          id: 'ess-3',
          badge: 'Card 3 · Classroom Example',
          title: 'Morning Routine & Hand-Raising',
          body: 'Students enter to a silent 5-minute retrieval quiz on the board. Desks face forward, materials are pre-staged, and speakers wait to be called on so every second stays on-task.',
          takeaway: 'Predictable routines leave zero ambiguity.',
          isInterpretationExample: true,
        },
      ] as KnowledgeCardData[],
      suggestedRules: [
        {
          id: 'ess-r1',
          text: 'Enter silently and start the 5-minute board warm-up before the bell finishes.',
          defaultTag: 'teacher_sets' as RuleTag,
          isInterpretationExample: true as const,
        },
        {
          id: 'ess-r2',
          text: 'Raise your hand and wait for the teacher’s nod before speaking.',
          defaultTag: 'teacher_sets' as RuleTag,
          isInterpretationExample: true as const,
        },
        {
          id: 'ess-r3',
          text: 'Keep notebooks organized using the posted daily checklist.',
          defaultTag: 'teacher_sets' as RuleTag,
          isInterpretationExample: true as const,
        },
      ] as SuggestedRuleData[],
      scenarioMove: {
        id: 'move-essentialism',
        text: 'Pause the lesson, point firmly to the posted hand-raising rule, wait for silence, and call on a raised hand.',
      },
    },

    progressivism: {
      id: 'progressivism' as PhilosophyId,
      name: 'Progressivism',
      subtitle: 'Learning by Doing',
      shortName: 'Progressivism',
      tagline: 'Problem solving, projects, teacher as facilitator, rules made together.',
      keywords: ['Projects', 'Problem solving', 'Facilitator', 'Shared rules'],
      cards: [
        {
          id: 'pro-1',
          badge: 'Card 1 · Core Idea',
          title: 'Active Inquiry & Real Problems',
          body: 'Progressivism treats school as a living workshop. Students learn deeply through hands-on projects, collaboration, and solving authentic problems tied to their curiosity.',
          takeaway: 'Experience and inquiry drive lasting learning.',
        },
        {
          id: 'pro-2',
          badge: 'Card 2 · Management Lens',
          title: 'Interactionalist Co-Creation',
          body: 'The teacher steps into a facilitator role (Interactionalist model). Instead of imposing every rule top-down, the class designs working norms together to support group work.',
          takeaway: 'People protect rules they helped build.',
        },
        {
          id: 'pro-3',
          badge: 'Card 3 · Classroom Example',
          title: 'Team Charter Before Lab Day',
          body: 'Before launching a neighborhood energy audit project, tables co-write 3 team norms for sharing tools and voices, with the teacher circulating to coach smooth collaboration.',
          takeaway: 'Buzzing workshops still run on clear shared agreements.',
          isInterpretationExample: true,
        },
      ] as KnowledgeCardData[],
      suggestedRules: [
        {
          id: 'pro-r1',
          text: 'Listen while a teammate tests an idea, then build on it with "Yes, and…"',
          defaultTag: 'we_set_together' as RuleTag,
          isInterpretationExample: true as const,
        },
        {
          id: 'pro-r2',
          text: 'Use our agreed table signal when group energy gets too loud to hear.',
          defaultTag: 'we_set_together' as RuleTag,
          isInterpretationExample: true as const,
        },
        {
          id: 'pro-r3',
          text: 'Rotate project roles (builder, scribe, presenter) every session.',
          defaultTag: 'we_set_together' as RuleTag,
          isInterpretationExample: true as const,
        },
      ] as SuggestedRuleData[],
      scenarioMove: {
        id: 'move-progressivism',
        text: 'Use the class chime, remind everyone of the discussion norm we agreed on, and turn it into a 30-second pair share.',
      },
    },

    reconstructionism: {
      id: 'reconstructionism' as PhilosophyId,
      name: 'Social Reconstructionism',
      subtitle: 'Justice & Dialogue',
      shortName: 'Reconstructionism',
      tagline: 'Social problems, debate rules, shared responsibility.',
      keywords: ['Social issues', 'Debate norms', 'Equity', 'Shared responsibility'],
      cards: [
        {
          id: 'rec-1',
          badge: 'Card 1 · Core Idea',
          title: 'Classrooms Change Society',
          body: 'Social Reconstructionism asks students to examine urgent social issues, challenge unfair systems, and practice civic agency right inside the classroom.',
          takeaway: 'Learning connects directly to community action and fairness.',
        },
        {
          id: 'rec-2',
          badge: 'Card 2 · Management Lens',
          title: 'Interactionalist Democracy',
          body: 'Management relies on shared responsibility and transparent debate norms (Interactionalist model). Rules exist to ensure marginalized or quiet voices are never drowned out.',
          takeaway: 'Fairness requires structured speaking power.',
        },
        {
          id: 'rec-3',
          badge: 'Card 3 · Classroom Example',
          title: 'Town-Hall Talking Tokens',
          body: 'During a lively debate on city housing, each student holds two speaking tokens. Once spent, they step back so peers who have not spoken can take the floor.',
          takeaway: 'Democratic rules protect both passion and inclusion.',
          isInterpretationExample: true,
        },
      ] as KnowledgeCardData[],
      suggestedRules: [
        {
          id: 'rec-r1',
          text: 'Critique arguments with evidence, never attack a classmate’s identity.',
          defaultTag: 'we_set_together' as RuleTag,
          isInterpretationExample: true as const,
        },
        {
          id: 'rec-r2',
          text: 'Pass the floor: step back after two turns until quiet voices speak.',
          defaultTag: 'we_set_together' as RuleTag,
          isInterpretationExample: true as const,
        },
        {
          id: 'rec-r3',
          text: 'Repair harm together in a 2-minute circle when debate crosses a line.',
          defaultTag: 'we_set_together' as RuleTag,
          isInterpretationExample: true as const,
        },
      ] as SuggestedRuleData[],
      scenarioMove: {
        id: 'move-reconstructionism',
        text: 'Name how calling out silences quieter peers, pass a speaking token, and let the class reset debate turns.',
      },
    },

    existentialism: {
      id: 'existentialism' as PhilosophyId,
      name: 'Existentialism',
      subtitle: 'Choice & Authenticity',
      shortName: 'Existentialism',
      tagline: 'Choice, dialogue, personal reflection, self-control.',
      keywords: ['Personal choice', 'Dialogue', 'Reflection', 'Self-control'],
      cards: [
        {
          id: 'exi-1',
          badge: 'Card 1 · Core Idea',
          title: 'Meaning Starts With Choice',
          body: 'Existentialism centers the individual learner’s freedom, authenticity, and responsibility. Students thrive when invited to choose questions and mediums that truly matter to them.',
          takeaway: 'Authentic choice builds real ownership.',
        },
        {
          id: 'exi-2',
          badge: 'Card 2 · Management Lens',
          title: 'Non-interventionist Trust',
          body: 'The teacher uses minimal external policing (Non-interventionist model). Instead of rigid commands, the teacher invites dialogue, personal reflection, and internal self-control.',
          takeaway: 'Discipline grows from inward reflection, not fear.',
        },
        {
          id: 'exi-3',
          badge: 'Card 3 · Classroom Example',
          title: 'Private Reflective Check-In',
          body: 'When a student drifts off-task during studio block, the teacher sits beside them quietly and asks: "What are you trying to create today, and what is getting in your way?"',
          takeaway: 'Choice pairs freedom with personal accountability.',
          isInterpretationExample: true,
        },
      ] as KnowledgeCardData[],
      suggestedRules: [
        {
          id: 'exi-r1',
          text: 'Choose your workspace and topic, and honor others’ focus to do the same.',
          defaultTag: 'students_decide' as RuleTag,
          isInterpretationExample: true as const,
        },
        {
          id: 'exi-r2',
          text: 'Pause for a 60-second personal check-in whenever energy disrupts others.',
          defaultTag: 'students_decide' as RuleTag,
          isInterpretationExample: true as const,
        },
        {
          id: 'exi-r3',
          text: 'Speak from "I" statements when sharing honest reflection in dialogue.',
          defaultTag: 'we_set_together' as RuleTag,
          isInterpretationExample: true as const,
        },
      ] as SuggestedRuleData[],
      scenarioMove: {
        id: 'move-existentialism',
        text: 'Pause calmly, ask students to notice how the noise affects their own thinking, and invite them to choose how to continue.',
      },
    },

    constructivism: {
      id: 'constructivism' as PhilosophyId,
      name: 'Constructivism',
      subtitle: 'Piaget & Vygotsky',
      shortName: 'Constructivism',
      tagline: 'Piaget (assimilation, accommodation), Vygotsky (ZPD), scaffolding: Wait, Ask, Hint, Step back.',
      keywords: ['Assimilation & Accommodation', 'Vygotsky ZPD', 'Wait, Ask, Hint, Step back', 'Scaffolding'],
      cards: [
        {
          id: 'con-1',
          badge: 'Card 1 · Core Idea',
          title: 'Piaget & Vygotsky in Action',
          body: 'Learners build mental models actively. Piaget showed we fit new ideas into schema (assimilation) or reshape schema when surprised (accommodation). Vygotsky mapped the Zone of Proximal Development (ZPD).',
          takeaway: 'Struggle at the edge of the ZPD is where growth happens.',
        },
        {
          id: 'con-2',
          badge: 'Card 2 · Management Lens',
          title: 'Scaffolding: Wait, Ask, Hint, Step Back',
          body: 'Within an Interactionalist classroom, the teacher manages thinking and behavior through four rhythmic moves: Wait for thinking, Ask an open prompt, offer a tiny Hint, then Step back.',
          takeaway: 'Support fades gradually as student competence grows.',
        },
        {
          id: 'con-3',
          badge: 'Card 3 · Classroom Example',
          title: 'Protecting Think-Time & ZPD Talk',
          body: 'When one student shouts the answer early, the teacher protects 8 seconds of silent Wait time so every brain can accommodate the puzzle, then asks pairs to compare reasoning.',
          takeaway: 'Management protects cognitive struggle, not just silence.',
          isInterpretationExample: true,
        },
      ] as KnowledgeCardData[],
      suggestedRules: [
        {
          id: 'con-r1',
          text: 'Protect 5 seconds of Wait Time—never steal someone else’s "aha!" moment.',
          defaultTag: 'we_set_together' as RuleTag,
          isInterpretationExample: true as const,
        },
        {
          id: 'con-r2',
          text: 'Ask a guiding question or give a small hint before giving a teammate the answer.',
          defaultTag: 'we_set_together' as RuleTag,
          isInterpretationExample: true as const,
        },
        {
          id: 'con-r3',
          text: 'Share rough first drafts openly—mistakes show our brains accommodating.',
          defaultTag: 'we_set_together' as RuleTag,
          isInterpretationExample: true as const,
        },
      ] as SuggestedRuleData[],
      scenarioMove: {
        id: 'move-constructivism',
        text: 'Hold up a "5-second Wait" hand sign so calling out stops stealing think-time, then Ask pairs to test their reasoning.',
      },
    },
  },

  lobby: {
    waitingTitle: 'You are in the Lobby!',
    waitingSubtitle: 'You have been randomly assigned to one of 5 philosophy teams. Wait for your teacher to start Move & Entry!',
    joinedCounterSuffix: 'joined',
    drawGroupsButton: 'Re-shuffle & Move (90s)',
    redrawGroupsButton: 'Re-shuffle & Move (90s)',
    redrawUsed: 'Re-shuffle used',
    revealInProgress: 'Shuffling all players into 5 equal teams…',
    rebalanceNote: 'Joining students are randomly balanced across all 5 teams.',
    studentsJoined: '5 Random Teams',
    noStudentsYet: 'Waiting for the first phone to join via link…',
    moveToGroup: 'Move to',
    onlineDot: 'Online',
    offlineDot: 'Away',
    sameNameTip: 'Tip: if your phone closes, rejoin with the exact same name to keep your group.',
  },

  moveStage: {
    groupBadgePrefix: 'Group',
    youAreIn: 'You are in Group',
    findYourGroup: 'Find your group',
    moveInstructionPrefix: 'Pick up your things and sit with Group',
    imHereButton: "I'm here!",
    confirmedHere: 'You tapped "I\'m here"!',
    waitingTeammates: 'A group can start once every member taps "I\'m here".',
    groupReadyBanner: 'All teammates are here! Your group is ready.',
    groupsReadySuffix: 'of 5 groups ready',
    arrivedLabel: 'Here',
    notHereLabel: 'Moving…',
    addLatePlaceholder: 'Late student name…',
    addLateButton: 'Add Late Student',
    removeStudent: 'Remove',
    reopenReveal: 'Replay Full-Screen Reveal',
  },

  groupWork: {
    writerBadge: 'Rotating Writer',
    youAreWriter: 'You are the Writer for this stage! Only you can edit and save the shared group answer.',
    otherIsWriterSuffix: 'is the Writer for this stage. Share your idea, propose edits, and vote 👍 / 👎.',
    notReadyWarning: 'Waiting for all group members to tap "I\'m here" before starting group edits.',
    step1Title: 'Step 1 · My Idea (Private until shared)',
    step1Hint: 'Write 1–2 sentences of your own idea first before peeking at teammates.',
    ideaPlaceholder: 'Write your 1–2 sentence idea here…',
    shareIdeaButton: 'Share My Idea to Group',
    ideaSharedStatus: 'Shared with your group!',
    step2Title: 'Step 2 · Group Idea Board (Who wrote what)',
    writtenBy: 'Written by',
    mergeIdeaButton: 'Merge into Answer',
    proposeTitle: 'Propose a Change',
    proposePlaceholder: 'Suggest an edit, rule, or risk for the Writer…',
    sendProposalButton: 'Send Proposal',
    proposalsHeading: 'Proposals & Team Votes',
    acceptProposalButton: 'Accept into Group Answer',
    acceptedLabel: 'Accepted',
    contributorsLabel: 'Contributors',
  },

  entryTicket: {
    question: 'What kind of classroom feels best for learning?',
    quietTitle: 'Quiet Room',
    quietDesc: 'Calm, structured, everyone focused on one voice at a time.',
    buzzingTitle: 'Buzzing Room',
    buzzingDesc: 'Energetic debate, movement, tables humming with projects.',
    votedConfirm: 'Vote locked in! Watch the live bar on the projector.',
    changeVote: 'Tap either card to switch your vote.',
    liveResults: 'Live Class Pulse',
    totalVotes: 'votes cast',
  },

  readStage: {
    cardsTitle: 'Your 3 Philosophy Cards',
    cardsHint: 'Tap each card to flip it. Flip all 3 to fill your ring!',
    flippedProgress: 'flipped',
    tapToFlip: 'Tap to flip',
    tapToReturn: 'Tap for front',
    allFlippedDone: 'All 3 cards unlocked! Try the two mini-labs below.',
    dialTitle: 'Interactive Lab 1 · "Who decides?" Dial',
    dialSubtitle: 'Slide or tap who holds the decision to see Krause, Bochner & Duchesne’s management model shift live.',
    whichMoveTitle: 'Interactive Lab 2 · "Which move fits?" Mini-Game',
    whichMoveSubtitle: 'Situation: A student refuses to start today’s task. Tap a teacher move to see which philosophy it reflects and why.',
    whichMoveCorrectPrefix: 'Matches',
    whichMoveTryAnother: 'Tap any move to compare all 5 philosophies!',
  },

  whichMoveOptions: [
    {
      id: 'wm-1',
      moveText: '"Let’s review the 3 steps on the board. Step 1 starts now—show me your heading in 30 seconds."',
      matchesPhilosophy: 'essentialism' as PhilosophyId,
      explanation: 'Clear teacher-directed expectations and brisk routine structure protect core task focus (Interventionist).',
      isInterpretationExample: true as const,
    },
    {
      id: 'wm-2',
      moveText: '"Which real problem on this project feels worth tackling first with your team?"',
      matchesPhilosophy: 'progressivism' as PhilosophyId,
      explanation: 'The teacher acts as facilitator, hooking the student back in through collaborative problem solving (Interactionalist).',
      isInterpretationExample: true as const,
    },
    {
      id: 'wm-3',
      moveText: '"If you opt out right now, who carries the extra load for our community—and how can we make the role fair?"',
      matchesPhilosophy: 'reconstructionism' as PhilosophyId,
      explanation: 'Connects individual action to shared community responsibility and equity (Interactionalist).',
      isInterpretationExample: true as const,
    },
    {
      id: 'wm-4',
      moveText: '"I notice you are holding back. What feels meaningful to you today, and what choice would help you begin?"',
      matchesPhilosophy: 'existentialism' as PhilosophyId,
      explanation: 'Honors personal autonomy through gentle dialogue rather than command (Non-interventionist).',
      isInterpretationExample: true as const,
    },
    {
      id: 'wm-5',
      moveText: '(Waits 5 seconds) "What part makes sense already? Here is one small hint on the first step—now try it while I step back."',
      matchesPhilosophy: 'constructivism' as PhilosophyId,
      explanation: 'Uses Constructivist scaffolding inside the student’s ZPD: Wait, Ask, Hint, Step back!',
      isInterpretationExample: true as const,
    },
  ] as WhichMoveOption[],

  decideStage: {
    scenarioBadge: 'Classroom Scenario',
    scenarioText:
      'Students keep calling out answers without raising their hands. The lesson is half done. What does your teacher do first?',
    stanceLabel: '1. Lock your group’s management stance:',
    chooseStarterLabel: '2. Pick a starter move (or write your own below):',
    customMoveLabel: '3. Group’s exact first move (live-synced with your team):',
    customMovePlaceholder: 'Describe what your philosophy’s teacher says and does first…',
    savedForGroup: 'Synced to your team workspace',
  },

  quickFire: {
    title: '"Who Is Speaking?" Quick-Fire',
    subtitle: 'Read the classroom quote and tap the matching philosophy within 10 seconds!',
    waitingForHost: 'Waiting for your teacher to launch the next 10-second quote…',
    launchQuestion: 'Launch Quote',
    nextQuestion: 'Next Quote',
    revealAnswer: 'Reveal & Score',
    questionProgress: 'Quote',
    secondsLeft: 's left',
    timeUp: 'Time’s up!',
    answered: 'Locked in!',
    correctToast: 'Spot on!',
    wrongToast: 'Not quite!',
    pointsLabel: 'pts',
    leaderboardTitle: 'Group Leaderboard',
    speedCapNote: '100 pts for accuracy + up to 25 speed pts (accuracy always wins!)',
  },

  quickFireQuestions: [
    {
      id: 'qf-1',
      quote: '"Before we discuss opinions, everyone needs the core facts memorized. Hands up, please—no shouting out."',
      answer: 'essentialism' as PhilosophyId,
      clue: 'Core knowledge + teacher-led routines.',
    },
    {
      id: 'qf-2',
      quote: '"Let’s pause the build and rewrite our workshop norms together so every team has fair tool access."',
      answer: 'progressivism' as PhilosophyId,
      clue: 'Projects + teacher facilitator + rules made together.',
    },
    {
      id: 'qf-3',
      quote: '"Who is being left out of this neighborhood policy? Use your debate tokens so quieter voices shape the solution."',
      answer: 'reconstructionism' as PhilosophyId,
      clue: 'Social problems + debate rules + shared responsibility.',
    },
    {
      id: 'qf-4',
      quote: '"I will not force a topic on you. Reflect for two minutes: what question matters enough for you to own?"',
      answer: 'existentialism' as PhilosophyId,
      clue: 'Choice + dialogue + personal reflection + self-control.',
    },
    {
      id: 'qf-5',
      quote: '"Hold on—wait five seconds before answering! Ask yourself what prior clue fits, take this tiny hint, and I’ll step back."',
      answer: 'constructivism' as PhilosophyId,
      clue: 'Scaffolding: Wait, Ask, Hint, Step back + ZPD.',
    },
    {
      id: 'qf-6',
      quote: '"When a new lab result breaks your old theory, your brain is accommodating—don’t rush past the struggle!"',
      answer: 'constructivism' as PhilosophyId,
      clue: 'Piaget’s assimilation & accommodation.',
    },
    {
      id: 'qf-7',
      quote: '"Freedom without self-control isn’t authentic. Step into the hallway, breathe, and decide how you want to re-enter."',
      answer: 'existentialism' as PhilosophyId,
      clue: 'Non-interventionist self-control and dialogue.',
    },
    {
      id: 'qf-8',
      quote: '"Our class rules aren’t just for quiet—they exist to keep civic debate respectful and hold us accountable to each other."',
      answer: 'reconstructionism' as PhilosophyId,
      clue: 'Debate rules + shared responsibility.',
    },
  ] as QuickFireQuestion[],

  buildStage: {
    title: 'Build 3 Rules + Name 1 Risk',
    subtitle: 'Tap suggested examples or write your own. Drag to reorder (1 = top priority) and tag who sets each rule.',
    rulesCount: 'Rules selected',
    suggestedHeading: 'Tap to add a suggested rule',
    customInputPlaceholder: 'Write your own classroom rule…',
    addCustomButton: 'Add Rule',
    maxThreeNote: 'Keep your strongest 3 rules! Remove one to swap in another.',
    dragHint: 'Drag handle or use arrows to reorder',
    moveUp: 'Move up',
    moveDown: 'Move down',
    removeRule: 'Remove',
    riskHeading: 'Name 1 Risk of Your Philosophy',
    riskHint: 'Every philosophy has a blind spot (e.g., too rigid, too chaotic, slow pacing). Name your biggest one:',
    riskPlaceholder: 'One real classroom risk of our approach is…',
  },

  shareStage: {
    presentingNow: 'Presenting Now',
    fullScreenPresent: 'Full-Screen Present Card',
    exitPresent: 'Close Present Card',
    moveLabel: 'First Move (Calling Out)',
    rulesLabel: 'Our 3 Classroom Rules',
    riskLabel: '1 Risk We Watch Out For',
    noRulesYet: 'No rules added yet.',
    noRiskYet: 'No risk named yet.',
    noMoveYet: 'No first move entered yet.',
    reactionsTitle: 'Live Reactions',
    reactionCooldown: 'Wait 2s',
    clap: 'Clap',
    idea: 'Great Idea',
    question: 'Question',
    listeningSheetTitle: 'Listening Sheet',
    ownGroupNote: 'Your team is up! Switch to Full-Screen Present Card if you are speaking.',
    rateLabel: 'Rate clarity & fit (1–5)',
    noteLabel: 'One quick note for this group',
    notePlaceholder: 'What stood out—a strong rule or a smart question?',
    saveListening: 'Save Note',
    savedListening: 'Saved to listening sheet!',
    averageRating: 'Avg Rating',
    notesCount: 'notes',
  },

  exitStage: {
    title: 'Exit Ticket · Your Philosophy Mix',
    subtitle: 'Adjust the 5 sliders to show your personal teaching philosophy blend right now.',
    slidersHeading: '1. My Philosophy Mix',
    promptsHeading: '2. Three Quick Reflections',
    prompts: [
      {
        label: 'Prompt 1',
        question: 'Today I realized my natural classroom instinct leans toward…',
        placeholder: 'e.g., Interactionalist norms because…',
      },
      {
        label: 'Prompt 2',
        question: 'One rule or move from another group I would borrow is…',
        placeholder: 'e.g., Wait-time before hands go up…',
      },
      {
        label: 'Prompt 3',
        question: 'When a student tests boundaries, the question I want to ask myself first is…',
        placeholder: 'e.g., Am I protecting thinking time or just control?',
      },
    ],
    submitButton: 'Submit Exit Ticket',
    submittedBanner: 'Exit Ticket submitted! Thank you for playing Philosophy Lab.',
  },

  teacher: {
    dashboardTitle: 'Teacher Control Deck',
    projectorMode: 'Projector View',
    exitProjector: 'Control Deck',
    resultsMode: 'Results & All Answers',
    roomCodeLabel: 'Room Code',
    scanToJoin: 'Scan QR or open link to join',
    copyJoinLink: 'Copy Join Link',
    copiedLink: 'Copied!',
    unlockNext: 'Unlock & Go To',
    stageLocked: 'Locked',
    stageUnlocked: 'Unlocked',
    stageCurrent: 'Live Now',
    presenterSelect: 'Active Presenter Group (1-min timer)',
    quickFireControls: 'Quick-Fire Game Control',
    exportSummary: 'Export JSON',
    exportCsv: 'Export CSV',
    resetAll: 'New Room',
    entryPulse: 'Quiet vs Buzzing Vote',
    groupProgress: '5 Group Workspaces',
    exitSummary: 'Exit Ticket Class Average',
    listeningWall: 'Live Listening Notes',
    expectedClassSize: 'Class Size Target',
  },

  resultsView: {
    title: 'Teacher Results View',
    subtitle: 'Live progress during the lesson + every group and student answer at the end.',
    tabDuring: 'During Lesson · Live Matrix',
    tabGroups: 'All Answers · 5 Groups',
    tabStudents: 'All Answers · Every Student',
    ideasHeading: 'Private & Shared Ideas',
    proposalsHeading: 'Proposals & Votes',
    exitPromptsHeading: 'Exit Ticket Reflections',
    noDataYet: 'No submissions yet.',
  },
} as const;

export type TranslationSchema = typeof en;
