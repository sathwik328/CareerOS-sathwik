export interface ChapterConfig {
  num: string;
  href: string;
  label: string;
  question: string;
  area: string;
  isComplete: (ctx: {
    onboardingCompleted: boolean;
    testDriveCount: number;
    hasChosenPath: boolean;
    milestoneCount: number;
    verifiedSkillCount: number;
    gapReportCount: number;
    hasIdentityKit: boolean;
    interviewCount: number;
    hasWeeklyPlan: boolean;
  }) => boolean;
}

export const CHAPTERS: ChapterConfig[] = [
  {
    num: '01',
    href: '/onboard',
    label: 'My Profile',
    question: 'Who am I?',
    area: 'Profile & Interests',
    isComplete: (c) => c.onboardingCompleted,
  },
  {
    num: '02',
    href: '/test-drive',
    label: 'Test Drive',
    question: 'What fits me?',
    area: 'Career Roleplay',
    isComplete: (c) => c.testDriveCount > 0,
  },
  {
    num: '03',
    href: '/futures',
    label: 'Parallel Futures',
    question: 'Which future do I choose?',
    area: 'Path & Parent Brief',
    isComplete: (c) => c.hasChosenPath,
  },
  {
    num: '04',
    href: '/roadmap',
    label: 'Roadmap',
    question: 'How do I get there?',
    area: 'Milestones & Reroutes',
    isComplete: (c) => c.hasChosenPath && c.milestoneCount > 0,
  },
  {
    num: '05',
    href: '/proof',
    label: 'Proof of Work',
    question: 'Can I prove my skills?',
    area: 'GitHub & Viva',
    isComplete: (c) => c.verifiedSkillCount > 0,
  },
  {
    num: '06',
    href: '/gap',
    label: 'Gap Compiler',
    question: 'Am I ready for the job?',
    area: 'JD Fit & Sprint',
    isComplete: (c) => c.gapReportCount > 0,
  },
  {
    num: '07',
    href: '/resume',
    label: 'Resume Studio',
    question: 'How do I present myself?',
    area: 'Resume & Pitch',
    isComplete: (c) => c.hasIdentityKit,
  },
  {
    num: '08',
    href: '/interview',
    label: 'Interview Coach',
    question: 'Can I crack the interview?',
    area: 'Mock Practice',
    isComplete: (c) => c.interviewCount > 0,
  },
  {
    num: '09',
    href: '/agent',
    label: 'Agent HQ',
    question: 'Who keeps me on track?',
    area: 'Weekly Cycle & Approvals',
    isComplete: (c) => c.hasWeeklyPlan,
  },
];
