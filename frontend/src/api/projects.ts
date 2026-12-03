import { apiRequest } from './client';

export interface ProjectRecommendation {
  title: string;
  description: string;
  career_field: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  required_skills: string[];
  skills_to_develop: string[];
  prerequisites: string[];
  estimated_hours: number;
  expected_outcome: string;
  reason: string;
  milestones: Array<{ title: string; description: string }>;
}

export interface StudentProject {
  id: string;
  title: string;
  description: string;
  career_field: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  status: 'active' | 'completed';
  github_url: string | null;
  demo_url: string | null;
  notes: string | null;
  completion_evidence: string | null;
  milestones: Array<{
    id: string;
    title: string;
    description: string | null;
    status: 'pending' | 'in_progress' | 'completed';
  }>;
}

export async function getProjectRecommendations(): Promise<{
  ai_powered: boolean;
  recommendations: ProjectRecommendation[];
}> {
  return apiRequest('/projects/recommend');
}

export async function getStudentProjects(): Promise<StudentProject[]> {
  return apiRequest('/projects');
}

export async function addProject(rec: ProjectRecommendation): Promise<StudentProject> {
  return apiRequest('/projects', {
    method: 'POST',
    body: JSON.stringify(rec),
  });
}

export async function updateProject(
  projectId: string,
  updates: {
    github_url?: string | null;
    demo_url?: string | null;
    notes?: string | null;
    status?: 'active' | 'completed';
    completion_evidence?: string | null;
  }
) {
  return apiRequest(`/projects/${projectId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function updateProjectMilestone(
  projectId: string,
  milestoneId: string,
  status: 'pending' | 'in_progress' | 'completed'
) {
  return apiRequest(`/projects/${projectId}/milestones/${milestoneId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
