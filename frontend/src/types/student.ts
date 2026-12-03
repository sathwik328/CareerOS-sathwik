export interface Student {
  id: string;
  email: string | null;
  display_name: string;
  auth_type: 'demo' | 'supabase';
  created_at: string;
  updated_at: string;
}

export interface StudentProfile {
  id: string;
  student_id: string;
  education_level: string | null;
  academic_year: string | null;
  branch: string | null;
  career_interests: string[];
  known_skills: string[];
  skill_level: string | null;
  has_projects: boolean | null;
  has_hackathon_exp: boolean | null;
  weekly_hours: number | null;
  biggest_difficulty: string | null;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}
