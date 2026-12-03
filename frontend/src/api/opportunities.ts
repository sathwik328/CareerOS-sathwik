import { apiRequest } from './client';

export interface Opportunity {
  id: string;
  title: string;
  organizer: string;
  description: string;
  opportunity_type: string;
  eligibility_criteria: string;
  required_skills: string[];
  education_requirements: string | null;
  location_mode: string;
  deadline: string | null;
  official_url: string;
  verification_status: 'verified' | 'sample_demo' | 'unverified';
  is_saved: boolean;
}

export async function getOpportunities(category?: string): Promise<Opportunity[]> {
  const qs = category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';
  return apiRequest(`/opportunities${qs}`);
}

export async function saveOpportunity(id: string) {
  return apiRequest(`/opportunities/${id}/save`, { method: 'POST' });
}

export async function unsaveOpportunity(id: string) {
  return apiRequest(`/opportunities/${id}/save`, { method: 'DELETE' });
}
