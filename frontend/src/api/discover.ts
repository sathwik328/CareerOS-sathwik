import { apiRequest } from './client';

export interface CareerDirection {
  title: string;
  summary: string;
  why_suggested: string;
  required_skills: string[];
  missing_skills: string[];
  difficulty_fit: string;
}

export interface ConfirmedGoal {
  id: string;
  title: string;
  required_skills: string[];
  status: string;
  reason: string | null;
}

export interface DiscoverySuggestionsResponse {
  ai_powered: boolean;
  directions: CareerDirection[];
  confirmed_goal: ConfirmedGoal | null;
}

export interface CareerExperiment {
  id: string;
  slug: string;
  career_field: string;
  title: string;
  description: string;
  prerequisites: string[];
  estimated_minutes: number;
  instructions: string;
  practical_activity: string;
  completion_criteria: string[];
  reflection_questions: string[];
  student_progress: {
    id: string;
    status: 'in_progress' | 'completed';
    reflection_answers: Record<string, string>;
    interest_rating: number | null;
    completed_at: string | null;
  } | null;
}

export interface ExplorationReport {
  completed_count: number;
  fields_explored: string[];
  average_interest_rating: number | null;
  experiments: Array<{
    id: string;
    interest_rating: number | null;
    reflection_answers: Record<string, string>;
    career_experiments: {
      title: string;
      career_field: string;
    };
  }>;
}

export async function getDiscoverySuggestions(): Promise<DiscoverySuggestionsResponse> {
  return apiRequest<DiscoverySuggestionsResponse>('/discovery/suggestions');
}

export async function confirmCareerGoal(
  title: string,
  requiredSkills: string[],
  reason?: string
): Promise<ConfirmedGoal> {
  return apiRequest<ConfirmedGoal>('/discovery/goal', {
    method: 'POST',
    body: JSON.stringify({ title, required_skills: requiredSkills, reason }),
  });
}

export async function getExperiments(): Promise<CareerExperiment[]> {
  return apiRequest<CareerExperiment[]>('/discovery/experiments');
}

export async function startExperiment(experimentId: string) {
  return apiRequest(`/discovery/experiments/${experimentId}/start`, {
    method: 'POST',
  });
}

export async function completeExperiment(
  experimentId: string,
  reflectionAnswers: Record<string, string>,
  interestRating: number
) {
  return apiRequest(`/discovery/experiments/${experimentId}/complete`, {
    method: 'POST',
    body: JSON.stringify({
      reflection_answers: reflectionAnswers,
      interest_rating: interestRating,
    }),
  });
}

export async function getExplorationReport(): Promise<ExplorationReport> {
  return apiRequest<ExplorationReport>('/discovery/report');
}
