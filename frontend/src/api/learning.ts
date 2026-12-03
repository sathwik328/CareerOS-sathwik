import { apiRequest } from './client';

export interface SkillGapAnalysis {
  career_goal: string | null;
  known_skills: string[];
  required_skills: string[];
  matched_skills: string[];
  missing_skills: string[];
  weekly_hours: number | null;
}

export interface LearningTask {
  id: string;
  milestone_id: string | null;
  skill_name: string;
  title: string;
  learning_objective: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  prerequisites: string[];
  resource_title: string | null;
  resource_url: string | null;
  practical_exercise: string;
  completion_criteria: string[];
  estimated_hours: number;
  reason: string;
  status: 'pending' | 'in_progress' | 'completed';
  submission_notes: string | null;
  completed_at: string | null;
}

export async function getSkillGap(): Promise<SkillGapAnalysis> {
  return apiRequest<SkillGapAnalysis>('/learning/skill-gap');
}

export async function getLearningTasks(): Promise<LearningTask[]> {
  return apiRequest<LearningTask[]>('/learning/tasks');
}

export async function generateLearningTasks(): Promise<{
  tasks: LearningTask[];
  weekly_hours_budget: number;
}> {
  return apiRequest('/learning/generate', { method: 'POST' });
}

export async function updateLearningTaskStatus(
  taskId: string,
  status: 'pending' | 'in_progress' | 'completed',
  submissionNotes?: string
): Promise<LearningTask> {
  return apiRequest<LearningTask>(`/learning/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, submission_notes: submissionNotes }),
  });
}
