import { supabase } from '../config/db.js';

export async function getSkillGapAnalysis(studentId: string) {
  const { data: profile } = await supabase
    .from('student_profiles')
    .select('known_skills, skill_level, weekly_hours')
    .eq('student_id', studentId)
    .single();

  const { data: goal } = await supabase
    .from('career_goals')
    .select('title, required_skills')
    .eq('student_id', studentId)
    .eq('status', 'confirmed')
    .maybeSingle();

  const known = profile?.known_skills ?? [];
  const knownLower = known.map((s: string) => s.toLowerCase());
  const required: string[] = goal?.required_skills ?? [];

  const matched = required.filter((r) =>
    knownLower.some((k: string) => r.toLowerCase().includes(k) || k.includes(r.toLowerCase()))
  );
  const missing = required.filter((r) => !matched.includes(r));

  return {
    career_goal: goal?.title ?? null,
    known_skills: known,
    required_skills: required,
    matched_skills: matched,
    missing_skills: missing,
    weekly_hours: profile?.weekly_hours ?? null,
  };
}

export async function listLearningTasks(studentId: string) {
  const { data, error } = await supabase
    .from('learning_tasks')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: true });

  if (error) throw new Error(`Failed to fetch learning tasks: ${error.message}`);
  return data ?? [];
}

export async function generateLearningTasks(studentId: string) {
  const gap = await getSkillGapAnalysis(studentId);
  if (!gap.career_goal) {
    return {
      error_code: 'GOAL_REQUIRED',
      message: 'Confirm a career goal in Discover before generating learning tasks.',
    };
  }

  const { data: milestones } = await supabase
    .from('roadmap_milestones')
    .select('id, title')
    .eq('student_id', studentId)
    .order('order_index', { ascending: true });

  const firstMilestoneId = milestones?.[0]?.id ?? null;
  const targetSkills = gap.missing_skills.length
    ? gap.missing_skills
    : gap.required_skills.length
    ? gap.required_skills
    : ['Git & GitHub', 'Core Programming', 'Problem Solving', 'Documentation', 'Testing'];

  const weeklyCap = gap.weekly_hours ?? 7;

  const templates = [
    {
      skill: targetSkills[0] ?? 'Git & GitHub',
      title: `Learn ${targetSkills[0] ?? 'Git & GitHub'} Fundamentals`,
      objective: `Understand core concepts and workflow of ${targetSkills[0] ?? 'Git & GitHub'}.`,
      level: 'beginner' as const,
      prerequisites: [],
      resource_title: 'Official Documentation & Interactive Guide',
      resource_url: 'https://git-scm.com/doc',
      exercise: 'Create a local repository, make 3 commits, and push to GitHub.',
      criteria: ['Repository created', '3 meaningful commits', 'Pushed to remote'],
      hours: Math.min(2, Math.max(1, weeklyCap)),
      reason: `${targetSkills[0] ?? 'Git'} is required for ${gap.career_goal} and not yet recorded in your skills.`,
    },
    {
      skill: targetSkills[1] ?? 'Core Programming',
      title: `Practice ${targetSkills[1] ?? 'Core Programming'} Syntax & Logic`,
      objective: `Build fluency in ${targetSkills[1] ?? 'Core Programming'} through small exercises.`,
      level: 'beginner' as const,
      prerequisites: [],
      resource_title: 'MDN / Official Language Tutorial',
      resource_url: 'https://developer.mozilla.org/',
      exercise: 'Solve 5 beginner logic problems using functions and loops.',
      criteria: ['5 exercises solved', 'Code runs without errors'],
      hours: Math.min(2, Math.max(1, weeklyCap)),
      reason: `Builds the core technical foundation needed for ${gap.career_goal}.`,
    },
    {
      skill: targetSkills[2] ?? 'Data Structures',
      title: `Applied ${targetSkills[2] ?? 'Data Structures'} Mini-Drill`,
      objective: 'Use arrays, maps/objects, and basic algorithms in practice.',
      level: 'beginner' as const,
      prerequisites: [targetSkills[1] ?? 'Core Programming'],
      resource_title: 'FreeCodeCamp Curriculum',
      resource_url: 'https://www.freecodecamp.org/',
      exercise: 'Implement a frequency counter and a search helper on a sample list.',
      criteria: ['Both helpers implemented', 'Tested with edge cases'],
      hours: 2,
      reason: `Required for technical problem solving in ${gap.career_goal}.`,
    },
    {
      skill: targetSkills[3] ?? 'APIs & Data',
      title: `Introduction to ${targetSkills[3] ?? 'APIs & Data'}`,
      objective: 'Understand how data is fetched, validated, and structured.',
      level: 'intermediate' as const,
      prerequisites: [targetSkills[1] ?? 'Core Programming'],
      resource_title: 'REST APIs & JSON Guide',
      resource_url: 'https://restfulapi.net/',
      exercise: 'Fetch a public JSON endpoint and display 3 parsed fields.',
      criteria: ['Validates response', 'Handles errors gracefully'],
      hours: 2,
      reason: `Connects your ${gap.career_goal} skills to real-world data.`,
    },
    {
      skill: 'Documentation & Testing',
      title: 'Write Clean READMEs & Basic Tests',
      objective: 'Document setup steps and verify core functions with assertions.',
      level: 'beginner' as const,
      prerequisites: [targetSkills[0] ?? 'Git & GitHub'],
      resource_title: 'Make a README',
      resource_url: 'https://www.makeareadme.com/',
      exercise: 'Write a README with setup, usage, and 2 test cases for a practice script.',
      criteria: ['Clear README', '2 passing test assertions'],
      hours: 1,
      reason: 'Essential for demonstrating your work in SkillProof and projects.',
    },
  ];

  const rows = templates.map((t) => ({
    student_id: studentId,
    milestone_id: firstMilestoneId,
    skill_name: t.skill,
    title: t.title,
    learning_objective: t.objective,
    level: t.level,
    prerequisites: t.prerequisites,
    resource_title: t.resource_title,
    resource_url: t.resource_url,
    practical_exercise: t.exercise,
    completion_criteria: t.criteria,
    estimated_hours: t.hours,
    reason: t.reason,
    status: 'pending',
  }));

  const { data, error } = await supabase
    .from('learning_tasks')
    .insert(rows)
    .select('*');

  if (error) throw new Error(`Failed to generate learning tasks: ${error.message}`);

  return { tasks: data ?? [], weekly_hours_budget: weeklyCap };
}

export async function updateLearningTask(
  studentId: string,
  taskId: string,
  status: 'pending' | 'in_progress' | 'completed',
  submissionNotes?: string
) {
  const { data, error } = await supabase
    .from('learning_tasks')
    .update({
      status,
      submission_notes: submissionNotes ?? null,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', taskId)
    .eq('student_id', studentId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(`Failed to update learning task: ${error?.message ?? 'Not found'}`);
  }

  await supabase.from('learning_history').insert({
    student_id: studentId,
    task_id: data.id,
    action: `task_${status}`,
    notes: submissionNotes ?? null,
  });

  await supabase.from('activity_logs').insert({
    student_id: studentId,
    action: `learning_task_${status}`,
    entity_type: 'learning_task',
    entity_id: data.id,
    metadata: { title: data.title, skill: data.skill_name },
  });

  return data;
}
