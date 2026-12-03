import { apiRequest } from './client';

export type SkillStage = 'interested' | 'learning' | 'practiced' | 'demonstrated';

export interface SkillPassport {
  disclaimer: string;
  career_goal: string | null;
  missing_for_goal: string[];
  skills: Array<{
    id: string;
    skill_name: string;
    stage: SkillStage;
    reason: string;
    verification_status: string;
    updated_at: string;
    evidence: Array<{
      id: string;
      evidence_type: string;
      title: string;
      reference_url: string | null;
      notes: string | null;
      created_at: string;
    }>;
  }>;
}

export async function getSkillPassport(): Promise<SkillPassport> {
  return apiRequest('/skills/passport');
}

export async function submitSkillEvidence(input: {
  skill_name: string;
  evidence_type:
    | 'learning_task'
    | 'project_milestone'
    | 'completed_project'
    | 'practical_exercise'
    | 'assessment';
  title: string;
  reference_url?: string;
  notes?: string;
  target_stage: SkillStage;
}) {
  return apiRequest('/skills/evidence', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
