import { z } from 'zod';

export const createStudentSchema = z.object({
  display_name: z.string().trim().min(1).max(80).optional(),
});

export const updateStudentProfileSchema = z
  .object({
    display_name: z.string().trim().min(1).max(80).optional(),
    education_level: z.string().trim().max(100).nullable().optional(),
    academic_year: z.string().trim().max(60).nullable().optional(),
    branch: z.string().trim().max(100).nullable().optional(),
    career_interests: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
    known_skills: z.array(z.string().trim().min(1).max(80)).max(50).optional(),
    skill_level: z.string().trim().max(60).nullable().optional(),
    has_projects: z.boolean().nullable().optional(),
    has_hackathon_exp: z.boolean().nullable().optional(),
    weekly_hours: z.number().int().min(0).max(168).nullable().optional(),
    biggest_difficulty: z.string().trim().max(500).nullable().optional(),
    onboarding_completed: z.boolean().optional(),
  })
  .strict();

export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentProfileInput = z.infer<typeof updateStudentProfileSchema>;
