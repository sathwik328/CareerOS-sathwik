import { z } from 'zod';
import { supabase } from '../config/db.js';
import { env } from '../config/env.js';

export const careerDirectionSchema = z.object({
  title: z.string().min(2),
  summary: z.string().min(10),
  why_suggested: z.string().min(10),
  required_skills: z.array(z.string()).min(2),
  missing_skills: z.array(z.string()),
  difficulty_fit: z.string(),
  fit_explanation: z.string().optional(),
});

export const aiDiscoveryResponseSchema = z.object({
  directions: z.array(careerDirectionSchema).min(1).max(3),
});

export type CareerDirection = z.infer<typeof careerDirectionSchema>;

interface ProfileRow {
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
}

function buildDeterministicDirections(profile: ProfileRow): CareerDirection[] {
  const interests = profile.career_interests.map((i) => i.toLowerCase());
  const skills = profile.known_skills.map((s) => s.toLowerCase());
  const hasSkill = (s: string) => skills.some((k) => k.includes(s));

  const catalog: CareerDirection[] = [];

  if (
    interests.some((i) => i.includes('software') || i.includes('web') || i.includes('dev')) ||
    hasSkill('c') ||
    hasSkill('java') ||
    hasSkill('javascript')
  ) {
    const req = ['Git & GitHub', 'Data Structures', 'JavaScript/TypeScript', 'Backend APIs'];
    catalog.push({
      title: 'Software Development',
      summary: 'Design, build, and maintain applications, APIs, and user-facing software.',
      why_suggested: `Matched to your ${
        profile.known_skills.length ? `existing skills (${profile.known_skills.join(', ')})` : 'profile'
      } and interest in building software.`,
      required_skills: req,
      missing_skills: req.filter((r) => !hasSkill(r.toLowerCase().split(' ')[0])),
      difficulty_fit: profile.skill_level ?? 'Beginner-friendly with structured practice',
    });
  }

  if (
    interests.some((i) => i.includes('ai') || i.includes('data') || i.includes('ml')) ||
    hasSkill('python') ||
    hasSkill('sql')
  ) {
    const req = ['Python', 'SQL', 'Statistics & Probability', 'Data Analysis'];
    catalog.push({
      title: 'Data Science & AI',
      summary: 'Analyze datasets, uncover patterns, and build predictive or AI-powered systems.',
      why_suggested: `Matched to your ${
        hasSkill('python') || hasSkill('sql') ? 'Python/SQL background' : 'declared interest in AI/Data'
      }.`,
      required_skills: req,
      missing_skills: req.filter((r) => !hasSkill(r.toLowerCase().split(' ')[0])),
      difficulty_fit: profile.skill_level ?? 'Moderate — requires math & Python foundations',
    });
  }

  if (interests.some((i) => i.includes('cyber') || i.includes('security') || i.includes('network'))) {
    const req = ['Computer Networking', 'Linux Fundamentals', 'Web Security Basics', 'Scripting'];
    catalog.push({
      title: 'Cybersecurity',
      summary: 'Protect systems, networks, and applications by understanding how attacks work.',
      why_suggested: 'Matched to your interest in security and systems.',
      required_skills: req,
      missing_skills: req.filter((r) => !hasSkill(r.toLowerCase().split(' ')[0])),
      difficulty_fit: 'Beginner-friendly starting with networking basics',
    });
  }

  if (catalog.length === 0) {
    catalog.push(
      {
        title: 'Software Development',
        summary: 'Build practical applications and learn core programming problem-solving.',
        why_suggested: 'Recommended as a versatile starting direction while you explore.',
        required_skills: ['Programming Fundamentals', 'Git & GitHub', 'Problem Solving'],
        missing_skills: ['Git & GitHub', 'Problem Solving'],
        difficulty_fit: 'Beginner-friendly',
      },
      {
        title: 'Data Science & AI',
        summary: 'Work with data, Python, and analytical thinking to solve real-world problems.',
        why_suggested: 'Offered for broad exploration alongside software engineering.',
        required_skills: ['Python', 'SQL', 'Data Analysis'],
        missing_skills: ['Python', 'SQL', 'Data Analysis'],
        difficulty_fit: 'Beginner-friendly',
      }
    );
  }

  return catalog.slice(0, 3);
}

async function callGeminiForDirections(profile: ProfileRow): Promise<CareerDirection[] | null> {
  if (!env.GEMINI_API_KEY) return null;

  const prompt = `You are CareerOS, a personalized career companion.
Student profile:
- Education: ${profile.education_level ?? 'Unknown'} (${profile.academic_year ?? 'Unknown'}, ${profile.branch ?? 'Unknown'})
- Interests: ${profile.career_interests.join(', ') || 'None specified'}
- Known skills: ${profile.known_skills.join(', ') || 'None specified'}
- Skill level: ${profile.skill_level ?? 'Unknown'}
- Weekly hours: ${profile.weekly_hours ?? 'Unknown'}
- Biggest difficulty: ${profile.biggest_difficulty ?? 'Unknown'}

Suggest up to 3 distinct career directions. Never assume an interest means they already have the skill.
Return ONLY valid JSON matching:
{"directions":[{"title":"...","summary":"...","why_suggested":"...","required_skills":["..."],"missing_skills":["..."],"difficulty_fit":"..."}]}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      if (!res.ok) continue;
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const parsed = aiDiscoveryResponseSchema.safeParse(JSON.parse(rawText));
      if (parsed.success) {
        return parsed.data.directions;
      }
    } catch {
      // Retry once on invalid JSON or network hiccup
    }
  }

  return null;
}

export async function getDiscoverySuggestions(studentId: string) {
  const { data: profile, error } = await supabase
    .from('student_profiles')
    .select('*')
    .eq('student_id', studentId)
    .single();

  if (error || !profile) {
    throw new Error('Student profile not found.');
  }

  const aiDirections = await callGeminiForDirections(profile as ProfileRow);
  const directions = aiDirections ?? buildDeterministicDirections(profile as ProfileRow);

  const { data: confirmedGoal } = await supabase
    .from('career_goals')
    .select('*')
    .eq('student_id', studentId)
    .eq('status', 'confirmed')
    .maybeSingle();

  return {
    ai_powered: aiDirections !== null,
    directions,
    confirmed_goal: confirmedGoal ?? null,
  };
}

export async function confirmCareerGoal(
  studentId: string,
  title: string,
  requiredSkills: string[],
  reason?: string
) {
  await supabase
    .from('career_goals')
    .update({ status: 'exploring' })
    .eq('student_id', studentId)
    .eq('status', 'confirmed');

  const { data, error } = await supabase
    .from('career_goals')
    .insert({
      student_id: studentId,
      title,
      required_skills: requiredSkills,
      status: 'confirmed',
      source: 'student',
      reason: reason ?? null,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(`Failed to confirm career goal: ${error?.message}`);
  }

  await supabase.from('activity_logs').insert({
    student_id: studentId,
    action: 'career_goal_confirmed',
    entity_type: 'career_goal',
    entity_id: data.id,
    metadata: { title },
  });

  return data;
}

export async function listExperiments(studentId: string) {
  const { data: experiments, error: expErr } = await supabase
    .from('career_experiments')
    .select('*')
    .order('created_at', { ascending: true });

  if (expErr) throw new Error(`Failed to load experiments: ${expErr.message}`);

  const { data: progress, error: progErr } = await supabase
    .from('student_experiments')
    .select('*')
    .eq('student_id', studentId);

  if (progErr) throw new Error(`Failed to load experiment progress: ${progErr.message}`);

  const progressMap = new Map(progress?.map((p) => [p.experiment_id, p]) ?? []);

  return (experiments ?? []).map((exp) => ({
    ...exp,
    student_progress: progressMap.get(exp.id) ?? null,
  }));
}

export async function startExperiment(studentId: string, experimentId: string) {
  const { data, error } = await supabase
    .from('student_experiments')
    .upsert(
      {
        student_id: studentId,
        experiment_id: experimentId,
        status: 'in_progress',
      },
      { onConflict: 'student_id,experiment_id' }
    )
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(`Failed to start experiment: ${error?.message}`);
  }

  return data;
}

export async function completeExperiment(
  studentId: string,
  experimentId: string,
  reflectionAnswers: Record<string, string>,
  interestRating: number
) {
  const { data, error } = await supabase
    .from('student_experiments')
    .upsert(
      {
        student_id: studentId,
        experiment_id: experimentId,
        status: 'completed',
        reflection_answers: reflectionAnswers,
        interest_rating: interestRating,
        completed_at: new Date().toISOString(),
      },
      { onConflict: 'student_id,experiment_id' }
    )
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(`Failed to complete experiment: ${error?.message}`);
  }

  await supabase.from('activity_logs').insert({
    student_id: studentId,
    action: 'experiment_completed',
    entity_type: 'student_experiment',
    entity_id: data.id,
    metadata: { experiment_id: experimentId, interest_rating: interestRating },
  });

  return data;
}

export async function getExplorationReport(studentId: string) {
  const { data, error } = await supabase
    .from('student_experiments')
    .select('*, career_experiments(*)')
    .eq('student_id', studentId)
    .eq('status', 'completed');

  if (error) throw new Error(`Failed to generate exploration report: ${error.message}`);

  const completed = data ?? [];
  const fieldsExplored = Array.from(
    new Set(completed.map((c) => c.career_experiments?.career_field).filter(Boolean))
  );
  const avgRating =
    completed.length > 0
      ? Number(
          (
            completed.reduce((sum, c) => sum + (c.interest_rating ?? 0), 0) /
            completed.length
          ).toFixed(1)
        )
      : null;

  return {
    completed_count: completed.length,
    fields_explored: fieldsExplored,
    average_interest_rating: avgRating,
    experiments: completed,
  };
}
