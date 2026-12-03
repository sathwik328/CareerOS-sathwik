import { apiRequest } from './client';

export interface StructuredRecommendation {
  recommendation_id: string;
  type: string;
  title: string;
  reason: string;
  based_on: string[];
  prerequisites: string[];
  estimated_hours: number;
  expected_outcome: string;
  completion_criteria: string[];
  next_action: string;
  status: 'proposed' | 'approved' | 'rejected';
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendation: StructuredRecommendation | null;
  ai_powered: boolean;
  created_at: string;
}

export interface WeeklyPlanResponse {
  plan: {
    id: string;
    week_start: string;
    week_end: string;
    total_available_hours: number;
    total_planned_hours: number;
    status: string;
  };
  tasks: Array<{
    id: string;
    category: string;
    title: string;
    estimated_hours: number;
    reason: string;
    expected_outcome: string;
    status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  }>;
}

export interface RecoveryPlan {
  id: string;
  reason: string;
  updated_available_hours: number;
  explanation: string;
  status: 'proposed' | 'approved' | 'rejected';
}

export async function chatWithAgent(message: string): Promise<{
  ai_powered: boolean;
  reply: string;
  recommendation: StructuredRecommendation;
}> {
  return apiRequest('/agent/chat', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export async function getAgentHistory(): Promise<AgentMessage[]> {
  return apiRequest('/agent/history');
}

export async function updateRecommendationStatus(
  recommendationId: string,
  status: 'approved' | 'rejected'
) {
  return apiRequest(`/agent/recommendations/${recommendationId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function getWeeklyPlan(): Promise<WeeklyPlanResponse | null> {
  return apiRequest('/agent/weekly-plan');
}

export async function generateWeeklyPlan(): Promise<WeeklyPlanResponse> {
  return apiRequest('/agent/weekly-plan', { method: 'POST' });
}

export async function updateWeeklyTaskStatus(
  taskId: string,
  status: 'pending' | 'in_progress' | 'completed' | 'skipped'
) {
  return apiRequest(`/agent/weekly-plan/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function proposeRecoveryPlan(
  reason: string,
  updatedAvailableHours: number
): Promise<RecoveryPlan> {
  return apiRequest('/agent/recovery-plan', {
    method: 'POST',
    body: JSON.stringify({
      reason,
      updated_available_hours: updatedAvailableHours,
    }),
  });
}

export async function approveRecoveryPlan(recoveryId: string): Promise<RecoveryPlan> {
  return apiRequest(`/agent/recovery-plan/${recoveryId}/approve`, {
    method: 'POST',
  });
}
