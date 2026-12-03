import { apiRequest } from './client';

export interface RoadmapMilestone {
  id: string;
  roadmap_id: string;
  horizon: 'short_term' | 'medium_term' | 'long_term';
  order_index: number;
  title: string;
  description: string;
  reason: string;
  required_skills: string[];
  prerequisites: string[];
  expected_outcome: string;
  completion_criteria: string[];
  status: 'pending' | 'in_progress' | 'completed';
  completion_evidence: string | null;
  completed_at: string | null;
}

export interface RoadmapResponse {
  roadmap: {
    id: string;
    career_goal_title: string;
    ai_powered: boolean;
    created_at: string;
  };
  milestones: RoadmapMilestone[];
}

export async function getCurrentRoadmap(): Promise<RoadmapResponse | null> {
  return apiRequest<RoadmapResponse | null>('/roadmaps/current');
}

export async function generateRoadmap(): Promise<RoadmapResponse> {
  return apiRequest<RoadmapResponse>('/roadmaps/generate', { method: 'POST' });
}

export async function completeMilestone(
  milestoneId: string,
  completionEvidence: string
): Promise<RoadmapMilestone> {
  return apiRequest<RoadmapMilestone>(`/roadmaps/milestones/${milestoneId}/complete`, {
    method: 'PATCH',
    body: JSON.stringify({ completion_evidence: completionEvidence }),
  });
}
