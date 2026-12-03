import crypto from 'crypto';
import { z } from 'zod';
import { supabase } from '../config/db.js';
import { env } from '../config/env.js';

export const structuredRecommendationSchema = z.object({
  recommendation_id: z.string().min(1),
  type: z.enum(['learning', 'project', 'experiment', 'opportunity', 'clarification', 'recovery']),
  title: z.string().min(3),
  reason: z.string().min(10),
  based_on: z.array(z.string()).min(1),
  prerequisites: z.array(z.string()),
  estimated_hours: z.number().nonnegative(),
  expected_outcome: z.string().min(5),
  completion_criteria: z.array(z.string()).min(1),
  next_action: z.string().min(3),
  status: z.enum(['proposed', 'approved', 'rejected']).default('proposed'),
});

export type StructuredRecommendation = z.infer<typeof structuredRecommendationSchema>;

async function gatherStudentContext(studentId: string) {
  const [
    profileRes,
    goalRes,
    skillsRes,
    tasksRes,
    projectsRes,
    expRes,
    roadmapRes,
    weeklyRes,
    savedOppRes,
  ] = await Promise.all([
    supabase.from('student_profiles').select('*').eq('student_id', studentId).single(),
    supabase.from('career_goals').select('*').eq('student_id', studentId).eq('status', 'confirmed').maybeSingle(),
    supabase.from('student_skills').select('*').eq('student_id', studentId),
    supabase.from('learning_tasks').select('id, title, skill_name, status, estimated_hours').eq('student_id', studentId),
    supabase.from('projects').select('id, title, status, difficulty').eq('student_id', studentId),
    supabase.from('student_experiments').select('status, interest_rating, career_experiments(title, career_field)').eq('student_id', studentId),
    supabase.from('roadmaps').select('id, career_goal_title').eq('student_id', studentId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('weekly_plans').select('id, total_available_hours, total_planned_hours, status').eq('student_id', studentId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('saved_opportunities').select('opportunity_id').eq('student_id', studentId),
  ]);

  return {
    profile: profileRes.data,
    confirmed_goal: goalRes.data,
    skills: skillsRes.data ?? [],
    learning_tasks: tasksRes.data ?? [],
    projects: projectsRes.data ?? [],
    experiments: expRes.data ?? [],
    roadmap: roadmapRes.data,
    latest_weekly_plan: weeklyRes.data,
    saved_opportunities_count: (savedOppRes.data ?? []).length,
  };
}

function buildDeterministicRecommendation(
  question: string,
  ctx: Awaited<ReturnType<typeof gatherStudentContext>>
): { reply: string; recommendation: StructuredRecommendation } {
  const p = ctx.profile;
  const knownSkills = (p?.known_skills ?? []) as string[];
  const interests = (p?.career_interests ?? []) as string[];
  const weeklyHours = p?.weekly_hours ?? 7;

  if (!p?.onboarding_completed) {
    return {
      reply: 'Before I can recommend your next step, please complete your 10-question onboarding so I understand your background, skills, and weekly availability.',
      recommendation: {
        recommendation_id: crypto.randomUUID(),
        type: 'clarification',
        title: 'Complete Student Onboarding',
        reason: 'Onboarding is not marked complete, so essential profile context is missing.',
        based_on: ['student_profiles.onboarding_completed'],
        prerequisites: [],
        estimated_hours: 0.5,
        expected_outcome: 'Saved education, skills, interests, and weekly availability.',
        completion_criteria: ['Submit all required onboarding questions'],
        next_action: 'Open Onboarding and complete your profile',
        status: 'proposed',
      },
    };
  }

  if (!ctx.confirmed_goal) {
    return {
      reply: `You have not confirmed a primary career goal yet (interests: ${interests.join(', ') || 'exploring'}). I recommend completing a Career Experiment in Discover before committing.`,
      recommendation: {
        recommendation_id: crypto.randomUUID(),
        type: 'experiment',
        title: 'Complete a Career Experiment in Discover',
        reason: 'No confirmed career goal exists yet; testing a field practically prevents guessing.',
        based_on: ['student_profiles.career_interests', 'career_goals.confirmed'],
        prerequisites: [],
        estimated_hours: 1,
        expected_outcome: 'Hands-on clarity on whether the field suits you.',
        completion_criteria: ['Start and complete 1 experiment', 'Submit reflection and rating'],
        next_action: 'Go to Discover and start an experiment',
        status: 'proposed',
      },
    };
  }

  const pendingTask = ctx.learning_tasks.find((t) => t.status !== 'completed');
  if (pendingTask) {
    return {
      reply: `Based on your confirmed goal (${ctx.confirmed_goal.title}), known skills (${knownSkills.join(', ') || 'none recorded'}), and ${weeklyHours}h/week availability, your best next step is completing "${pendingTask.title}".`,
      recommendation: {
        recommendation_id: crypto.randomUUID(),
        type: 'learning',
        title: pendingTask.title,
        reason: `Supports your ${ctx.confirmed_goal.title} goal and addresses ${pendingTask.skill_name} within your ${weeklyHours}h/week budget.`,
        based_on: ['career_goals.selected_goal', 'learning_tasks.pending', 'student_profiles.weekly_hours'],
        prerequisites: [],
        estimated_hours: Number(pendingTask.estimated_hours ?? 2),
        expected_outcome: `Develop practical ${pendingTask.skill_name} capability.`,
        completion_criteria: ['Complete the practical exercise', 'Mark task complete in Learn & Upskill'],
        next_action: 'Open Learn & Upskill and start this task',
        status: 'proposed',
      },
    };
  }

  return {
    reply: `You are making steady progress toward ${ctx.confirmed_goal.title} with ${knownSkills.join(', ') || 'foundational'} skills. Your next step is building a skill-matched project in My Projects.`,
    recommendation: {
      recommendation_id: crypto.randomUUID(),
      type: 'project',
      title: `Build a ${ctx.confirmed_goal.title} Project`,
      reason: `Converts your ${knownSkills.join(', ') || 'current'} skills into demonstrable evidence for SkillProof.`,
      based_on: ['career_goals.selected_goal', 'student_profiles.known_skills', 'projects.active'],
      prerequisites: knownSkills.slice(0, 2),
      estimated_hours: Math.min(8, weeklyHours),
      expected_outcome: 'A working GitHub repository with documented milestones.',
      completion_criteria: ['Add project to workspace', 'Complete milestones', 'Save GitHub URL'],
      next_action: 'Open My Projects and add a recommended project',
      status: 'proposed',
    },
  };
}

async function callGeminiAgent(
  question: string,
  ctx: Awaited<ReturnType<typeof gatherStudentContext>>
): Promise<{ reply: string; recommendation: StructuredRecommendation } | null> {
  if (!env.GEMINI_API_KEY) return null;

  const prompt = `You are CareerOS AI Career Agent. Answer the student's question using ONLY their actual database state.
Student Question: "${question}"
Context: ${JSON.stringify(ctx)}

Rules:
- Never invent achievements or assume skills from interests.
- Return ONLY valid JSON:
{"reply":"concise helpful answer referencing actual data","recommendation":{"recommendation_id":"uuid","type":"learning|project|experiment|opportunity|clarification|recovery","title":"...","reason":"...","based_on":["..."],"prerequisites":["..."],"estimated_hours":2,"expected_outcome":"...","completion_criteria":["..."],"next_action":"...","status":"proposed"}}`;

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
      const parsedJson = JSON.parse(raw) as { reply?: string; recommendation?: unknown };
      const rec = structuredRecommendationSchema.safeParse(parsedJson.recommendation);
      if (parsedJson.reply && rec.success) {
        return { reply: parsedJson.reply, recommendation: rec.data };
      }
    } catch {
      // retry once
    }
  }
  return null;
}

export async function chatWithAgent(studentId: string, message: string) {
  const ctx = await gatherStudentContext(studentId);
  const aiResult = await callGeminiAgent(message, ctx);
  const finalResult = aiResult ?? buildDeterministicRecommendation(message, ctx);

  let { data: conv } = await supabase
    .from('agent_conversations')
    .select('id')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!conv) {
    const { data: created } = await supabase
      .from('agent_conversations')
      .insert({ student_id: studentId, title: 'Career Agent Session' })
      .select('id')
      .single();
    conv = created;
  }

  if (conv) {
    await supabase.from('agent_messages').insert([
      {
        conversation_id: conv.id,
        student_id: studentId,
        role: 'user',
        content: message,
        ai_powered: false,
      },
      {
        conversation_id: conv.id,
        student_id: studentId,
        role: 'assistant',
        content: finalResult.reply,
        recommendation: finalResult.recommendation,
        ai_powered: aiResult !== null,
      },
    ]);
  }

  await supabase.from('agent_recommendations').insert({
    student_id: studentId,
    ...finalResult.recommendation,
  });

  return {
    ai_powered: aiResult !== null,
    reply: finalResult.reply,
    recommendation: finalResult.recommendation,
  };
}

export async function getAgentHistory(studentId: string) {
  const { data: conv } = await supabase
    .from('agent_conversations')
    .select('id')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!conv) return [];

  const { data: messages } = await supabase
    .from('agent_messages')
    .select('*')
    .eq('conversation_id', conv.id)
    .eq('student_id', studentId)
    .order('created_at', { ascending: true });

  return messages ?? [];
}

export async function updateRecommendationStatus(
  studentId: string,
  recommendationId: string,
  status: 'approved' | 'rejected'
) {
  const { data, error } = await supabase
    .from('agent_recommendations')
    .update({ status })
    .eq('recommendation_id', recommendationId)
    .eq('student_id', studentId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(`Failed to update recommendation: ${error?.message ?? 'Not found'}`);
  }
  return data;
}
