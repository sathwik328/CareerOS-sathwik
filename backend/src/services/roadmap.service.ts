import { z } from 'zod';
import { supabase } from '../config/db.js';
import { env } from '../config/env.js';

const milestoneSchema = z.object({
  horizon: z.enum(['short_term', 'medium_term', 'long_term']),
  title: z.string().min(3),
  description: z.string().min(10),
  reason: z.string().min(10),
  required_skills: z.array(z.string()).min(1),
  prerequisites: z.array(z.string()),
  expected_outcome: z.string().min(5),
  completion_criteria: z.array(z.string()).min(1),
});

const aiRoadmapSchema = z.object({
  milestones: z.array(milestoneSchema).min(3).max(6),
});

type GeneratedMilestone = z.infer<typeof milestoneSchema>;

function buildDeterministicMilestones(
  goalTitle: string,
  requiredSkills: string[],
  knownSkills: string[],
  skillLevel: string | null,
  weeklyHours: number | null,
  completedExperimentsCount: number
): GeneratedMilestone[] {
  const isBeginner = !skillLevel || skillLevel.toLowerCase() === 'beginner';
  const hoursNote = weeklyHours ? `sized for ${weeklyHours} hrs/week` : 'at a steady pace';
  const expNote =
    completedExperimentsCount > 0
      ? `Building on your ${completedExperimentsCount} completed Career Experiment(s), `
      : '';

  return [
    {
      horizon: 'short_term',
      title: `Core Foundations for ${goalTitle}`,
      description: `Establish essential tooling and foundational concepts (${hoursNote}).`,
      reason: `${expNote}You currently know ${
        knownSkills.length ? knownSkills.join(', ') : 'no recorded skills yet'
      }; ${isBeginner ? 'foundations must come before advanced frameworks.' : 'solidifying core tooling accelerates delivery.'}`,
      required_skills: requiredSkills.slice(0, 2).length
        ? requiredSkills.slice(0, 2)
        : ['Git & GitHub', 'Core Programming'],
      prerequisites: [],
      expected_outcome: 'Set up version control and complete foundational exercises.',
      completion_criteria: [
        'Complete core foundational learning tasks',
        'Push at least 1 practice repository to GitHub',
      ],
    },
    {
      horizon: 'medium_term',
      title: `Applied ${goalTitle} Practice`,
      description: 'Apply core skills to structured problem-solving and small-scale builds.',
      reason: `Bridges your ${skillLevel ?? 'current'} level toward practical ${goalTitle} competence.`,
      required_skills: requiredSkills.slice(1, 3).length
        ? requiredSkills.slice(1, 3)
        : ['Problem Solving', 'Structured Coding'],
      prerequisites: [`Core Foundations for ${goalTitle}`],
      expected_outcome: 'Demonstrate applied skills through guided exercises.',
      completion_criteria: [
        'Complete 3+ intermediate learning tasks',
        'Document solutions clearly',
      ],
    },
    {
      horizon: 'long_term',
      title: `End-to-End ${goalTitle} Showcase`,
      description: 'Build and document a complete portfolio-ready project.',
      reason: `Converts your ${goalTitle} skills into demonstrable evidence for internships or hackathons.`,
      required_skills: requiredSkills.length ? requiredSkills : [goalTitle],
      prerequisites: [`Applied ${goalTitle} Practice`],
      expected_outcome: 'A working, documented project hosted on GitHub.',
      completion_criteria: [
        'Complete all project milestones',
        'Publish repository with README and usage instructions',
      ],
    },
  ];
}

async function callGeminiForRoadmap(
  goalTitle: string,
  profile: Record<string, unknown>,
  completedExperiments: string[]
): Promise<GeneratedMilestone[] | null> {
  if (!env.GEMINI_API_KEY) return null;

  const prompt = `You are CareerOS. Generate a realistic, practical roadmap for a student.
Confirmed Career Goal: ${goalTitle}
Education: ${String(profile.education_level ?? 'Unknown')} (${String(profile.academic_year ?? 'Unknown')}, ${String(profile.branch ?? 'Unknown')})
Known Skills: ${Array.isArray(profile.known_skills) ? profile.known_skills.join(', ') : 'None'}
Skill Level: ${String(profile.skill_level ?? 'Beginner')}
Weekly Hours: ${String(profile.weekly_hours ?? 'Unknown')}
Completed Experiments: ${completedExperiments.join(', ') || 'None'}

Rules:
- Return 3 to 5 milestones covering short_term, medium_term, and long_term.
- Never recommend advanced frameworks before foundations for beginners.
- Explain "reason" using the student's actual data.
Return ONLY valid JSON:
{"milestones":[{"horizon":"short_term","title":"...","description":"...","reason":"...","required_skills":["..."],"prerequisites":["..."],"expected_outcome":"...","completion_criteria":["..."]}]}`;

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
      const raw = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) continue;
      const parsed = aiRoadmapSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data.milestones;
    } catch {
      // retry once
    }
  }
  return null;
}

export async function getCurrentRoadmap(studentId: string) {
  const { data: roadmap, error } = await supabase
    .from('roadmaps')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Failed to fetch roadmap: ${error.message}`);
  if (!roadmap) return null;

  const { data: milestones, error: mErr } = await supabase
    .from('roadmap_milestones')
    .select('*')
    .eq('roadmap_id', roadmap.id)
    .order('order_index', { ascending: true });

  if (mErr) throw new Error(`Failed to fetch milestones: ${mErr.message}`);

  return { roadmap, milestones: milestones ?? [] };
}

export async function generateRoadmap(studentId: string) {
  const { data: goal } = await supabase
    .from('career_goals')
    .select('*')
    .eq('student_id', studentId)
    .eq('status', 'confirmed')
    .maybeSingle();

  if (!goal) {
    return {
      error_code: 'GOAL_REQUIRED',
      message: 'Please confirm a career goal in Discover before generating a roadmap.',
    };
  }

  const { data: profile } = await supabase
    .from('student_profiles')
    .select('*')
    .eq('student_id', studentId)
    .single();

  const { data: expRows } = await supabase
    .from('student_experiments')
    .select('career_experiments(title)')
    .eq('student_id', studentId)
    .eq('status', 'completed');

  const completedExpTitles = (expRows ?? [])
    .map((r) => (r.career_experiments as unknown as { title?: string } | null)?.title)
    .filter((t): t is string => Boolean(t));

  const aiMilestones = await callGeminiForRoadmap(
    goal.title,
    profile ?? {},
    completedExpTitles
  );

  const milestonesToInsert =
    aiMilestones ??
    buildDeterministicMilestones(
      goal.title,
      goal.required_skills ?? [],
      profile?.known_skills ?? [],
      profile?.skill_level ?? null,
      profile?.weekly_hours ?? null,
      completedExpTitles.length
    );

  // Preserve any previously completed milestones
  const existing = await getCurrentRoadmap(studentId);
  const completedTitles = new Set(
    (existing?.milestones ?? [])
      .filter((m) => m.status === 'completed')
      .map((m) => m.title)
  );

  const { data: newRoadmap, error: rErr } = await supabase
    .from('roadmaps')
    .insert({
      student_id: studentId,
      career_goal_id: goal.id,
      career_goal_title: goal.title,
      ai_powered: aiMilestones !== null,
    })
    .select('*')
    .single();

  if (rErr || !newRoadmap) {
    throw new Error(`Failed to save roadmap: ${rErr?.message}`);
  }

  const rows = milestonesToInsert.map((m, idx) => ({
    roadmap_id: newRoadmap.id,
    student_id: studentId,
    horizon: m.horizon,
    order_index: idx,
    title: m.title,
    description: m.description,
    reason: m.reason,
    required_skills: m.required_skills,
    prerequisites: m.prerequisites,
    expected_outcome: m.expected_outcome,
    completion_criteria: m.completion_criteria,
    status: completedTitles.has(m.title)
      ? 'completed'
      : idx === 0
      ? 'in_progress'
      : 'pending',
  }));

  const { data: insertedMilestones, error: mErr } = await supabase
    .from('roadmap_milestones')
    .insert(rows)
    .select('*');

  if (mErr) {
    throw new Error(`Failed to save milestones: ${mErr.message}`);
  }

  await supabase.from('activity_logs').insert({
    student_id: studentId,
    action: 'roadmap_generated',
    entity_type: 'roadmap',
    entity_id: newRoadmap.id,
    metadata: { goal: goal.title, milestone_count: rows.length },
  });

  return { roadmap: newRoadmap, milestones: insertedMilestones ?? [] };
}

export async function completeMilestone(
  studentId: string,
  milestoneId: string,
  evidence: string
) {
  const { data, error } = await supabase
    .from('roadmap_milestones')
    .update({
      status: 'completed',
      completion_evidence: evidence,
      completed_at: new Date().toISOString(),
    })
    .eq('id', milestoneId)
    .eq('student_id', studentId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(`Failed to complete milestone: ${error?.message ?? 'Not found'}`);
  }

  await supabase.from('activity_logs').insert({
    student_id: studentId,
    action: 'milestone_completed',
    entity_type: 'roadmap_milestone',
    entity_id: data.id,
    metadata: { title: data.title },
  });

  return data;
}
