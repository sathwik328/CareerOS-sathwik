import { apiRequest } from './client';

export interface TestDriveResult {
  id: string;
  role: string;
  instinct_score: number;
  summary: string;
  created_at: string;
}

export interface CareerCatalogItem {
  id: string;
  title: string;
  exams: string;
  cost_inr: string;
  years_to_salary: string;
  day_at_25: string;
  required_skills: string[];
}

export interface ChosenPath {
  id: string;
  path_id: string;
  title: string;
  compared_with: string | null;
  parent_brief_lang: 'en' | 'hi' | 'te';
  parent_brief: string | null;
}

export interface GapReport {
  id: string;
  target_role: string;
  hireability_score: number;
  gaps: string[];
  sprint_weeks: Array<{ week: number; focus: string; deliverable: string }>;
  resume_bullets: string[];
  pushed_to_roadmap: boolean;
}

export interface IdentityKit {
  headline: string;
  about: string;
  pitch_30s: string;
  resume_markdown: string;
}

export interface InterviewSession {
  id: string;
  role: string;
  level: string;
  average_score: number;
  questions: Array<{
    question: string;
    answer: string;
    score: number;
    sample_answer: string;
  }>;
  created_at: string;
}

export interface BaseCampSummary {
  readiness: {
    total: number;
    breakdown: Record<string, number>;
    caption: string;
  };
  counts: {
    test_drives: number;
    has_chosen_path: boolean;
    verified_skills: number;
    done_milestones: number;
    total_milestones: number;
    pending_proposals: number;
  };
  next_milestone: { title: string; status: string } | null;
  deadlines: Array<{
    id: string;
    title: string;
    organizer: string;
    deadline: string | null;
    status: string;
  }>;
}

export const getTestDrives = () => apiRequest<TestDriveResult[]>('/test-drive');
export const submitTestDrive = (
  role: string,
  answers: Array<{ scenario: string; choice: string; score: number }>
) =>
  apiRequest<TestDriveResult>('/test-drive', {
    method: 'POST',
    body: JSON.stringify({ role, answers }),
  });

export const getFutures = () =>
  apiRequest<{ catalog: CareerCatalogItem[]; chosen: ChosenPath | null }>('/futures');
export const chooseFuture = (path_id: string, compared_with: string, lang: 'en' | 'hi' | 'te') =>
  apiRequest<ChosenPath>('/futures', {
    method: 'POST',
    body: JSON.stringify({ path_id, compared_with, lang }),
  });

export const verifyGithubViva = (
  github_username: string,
  skill_name: string,
  viva_answer: string
) =>
  apiRequest<{ score: number; repoSummary: string; repoUrl: string }>('/proof/github-viva', {
    method: 'POST',
    body: JSON.stringify({ github_username, skill_name, viva_answer }),
  });

export const getGapReports = () => apiRequest<GapReport[]>('/gap-compiler');
export const compileGap = (target_role: string, job_description: string) =>
  apiRequest<GapReport>('/gap-compiler', {
    method: 'POST',
    body: JSON.stringify({ target_role, job_description }),
  });
export const pushGapSprint = (reportId: string) =>
  apiRequest<{ pushed: boolean }>(`/gap-compiler/${reportId}/push`, { method: 'POST' });

export const getIdentityKit = () => apiRequest<IdentityKit>('/resume-studio');
export const saveIdentityKit = (kit: IdentityKit) =>
  apiRequest<IdentityKit>('/resume-studio', {
    method: 'POST',
    body: JSON.stringify(kit),
  });

export const getInterviewSessions = () => apiRequest<InterviewSession[]>('/interview-coach');
export const submitInterview = (
  role: string,
  level: string,
  qa: Array<{ question: string; answer: string }>
) =>
  apiRequest<InterviewSession>('/interview-coach', {
    method: 'POST',
    body: JSON.stringify({ role, level, qa }),
  });

export const getBaseCamp = () => apiRequest<BaseCampSummary>('/base-camp');
export const planMyDay = (minutes: 15 | 30 | 60 | 120) =>
  apiRequest<{
    focus: string;
    tasks: Array<{ title: string; minutes: number; why: string; href: string }>;
  }>('/base-camp/plan-day', {
    method: 'POST',
    body: JSON.stringify({ minutes }),
  });

export const loadDemoPersona = (persona: 'ananya' | 'rohit') =>
  apiRequest<{ loaded: string }>('/demo/load', {
    method: 'POST',
    body: JSON.stringify({ persona }),
  });

export const exportMyData = () => apiRequest<Record<string, unknown>>('/account/export');
export const deleteMyAccount = () => apiRequest<{ deleted: boolean }>('/account', { method: 'DELETE' });
