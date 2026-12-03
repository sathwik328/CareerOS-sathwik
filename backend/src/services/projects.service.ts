import { supabase } from '../config/db.js';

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

export async function recommendProjects(studentId: string) {
  const { data: profile } = await supabase
    .from('student_profiles')
    .select('known_skills, skill_level, weekly_hours, career_interests')
    .eq('student_id', studentId)
    .single();

  const { data: goal } = await supabase
    .from('career_goals')
    .select('title')
    .eq('student_id', studentId)
    .eq('status', 'confirmed')
    .maybeSingle();

  const skillLevel = (profile?.skill_level ?? 'Beginner').toLowerCase();
  const isBeginner = skillLevel === 'beginner';
  const goalTitle = goal?.title ?? profile?.career_interests?.[0] ?? 'Software Development';
  const known = profile?.known_skills ?? [];

  const recommendations: ProjectRecommendation[] = [
    {
      title: 'Personal Expense & Budget CLI/Web Tracker',
      description:
        'Build a clean application to record, categorize, and summarize weekly expenses with persistent storage.',
      career_field: goalTitle,
      difficulty: 'beginner',
      required_skills: known.length ? known.slice(0, 2) : ['Programming Basics'],
      skills_to_develop: ['Data Structures', 'Input Validation', 'Git & GitHub'],
      prerequisites: ['Basic programming syntax'],
      estimated_hours: 8,
      expected_outcome: 'A working expense tracker hosted on GitHub with a clear README.',
      reason: `Matched to your ${profile?.skill_level ?? 'Beginner'} level and ${
        profile?.weekly_hours ?? 7
      }h/week schedule without requiring advanced frameworks.`,
      milestones: [
        { title: 'Define expense data model & CLI/UI inputs', description: 'Plan fields: amount, category, date.' },
        { title: 'Implement add & list expense functions', description: 'Store and display entries cleanly.' },
        { title: 'Add category summary & input validation', description: 'Prevent negative or invalid amounts.' },
        { title: 'Test edge cases & publish to GitHub', description: 'Write README with usage examples.' },
      ],
    },
    {
      title: 'Student Study & Task Planner',
      description:
        'Create a task manager that organizes weekly study blocks, priorities, and completion status.',
      career_field: goalTitle,
      difficulty: isBeginner ? 'beginner' : 'intermediate',
      required_skills: ['Git & GitHub', 'Core Programming'],
      skills_to_develop: ['State Management', 'CRUD Operations', 'Testing'],
      prerequisites: ['Basic programming syntax', 'Functions & arrays'],
      estimated_hours: 10,
      expected_outcome: 'A functional study planner demonstrating CRUD and state persistence.',
      reason: `Directly reinforces ${goalTitle} fundamentals while solving a real student workflow.`,
      milestones: [
        { title: 'Design task schema & priority rules', description: 'Define title, due date, and status.' },
        { title: 'Build task creation and filtering', description: 'Filter by pending vs completed.' },
        { title: 'Add edit/delete and local or DB persistence', description: 'Ensure tasks survive reload.' },
        { title: 'Document architecture & push to GitHub', description: 'Include screenshots and setup steps.' },
      ],
    },
    {
      title: isBeginner
        ? 'Public API Data Explorer'
        : 'Full-Stack REST API & Dashboard',
      description: isBeginner
        ? 'Fetch data from a public JSON API, handle loading/error states, and display clean summary cards.'
        : 'Build a validated REST API with database persistence and a responsive frontend.',
      career_field: goalTitle,
      difficulty: isBeginner ? 'beginner' : 'intermediate',
      required_skills: ['Programming Basics', 'JSON'],
      skills_to_develop: ['API Integration', 'Error Handling', 'Documentation'],
      prerequisites: ['Basic programming syntax'],
      estimated_hours: isBeginner ? 8 : 14,
      expected_outcome: 'A live or documented data explorer handling real API responses.',
      reason: `Introduces real-world data handling appropriate for your ${
        profile?.skill_level ?? 'Beginner'
      } stage.`,
      milestones: [
        { title: 'Select public API & inspect JSON schema', description: 'Verify endpoints and rate limits.' },
        { title: 'Implement fetch & error handling', description: 'Handle network failures gracefully.' },
        { title: 'Render structured summary views', description: 'Display key fields cleanly.' },
        { title: 'Write README & publish repository', description: 'Document API source and setup.' },
      ],
    },
  ];

  return { ai_powered: false, recommendations };
}

export async function listStudentProjects(studentId: string) {
  const { data: projects, error } = await supabase
    .from('projects')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch projects: ${error.message}`);

  const { data: milestones, error: mErr } = await supabase
    .from('project_milestones')
    .select('*')
    .eq('student_id', studentId)
    .order('order_index', { ascending: true });

  if (mErr) throw new Error(`Failed to fetch project milestones: ${mErr.message}`);

  const mMap = new Map<string, typeof milestones>();
  for (const m of milestones ?? []) {
    const list = mMap.get(m.project_id) ?? [];
    list.push(m);
    mMap.set(m.project_id, list);
  }

  return (projects ?? []).map((p) => ({
    ...p,
    milestones: mMap.get(p.id) ?? [],
  }));
}

export async function addProjectToWorkspace(
  studentId: string,
  input: ProjectRecommendation
) {
  const { data: project, error } = await supabase
    .from('projects')
    .insert({
      student_id: studentId,
      title: input.title,
      description: input.description,
      career_field: input.career_field,
      difficulty: input.difficulty,
      required_skills: input.required_skills,
      skills_to_develop: input.skills_to_develop,
      prerequisites: input.prerequisites,
      estimated_hours: input.estimated_hours,
      expected_outcome: input.expected_outcome,
      reason: input.reason,
      status: 'active',
    })
    .select('*')
    .single();

  if (error || !project) {
    throw new Error(`Failed to add project: ${error?.message}`);
  }

  const milestoneRows = input.milestones.map((m, idx) => ({
    project_id: project.id,
    student_id: studentId,
    order_index: idx,
    title: m.title,
    description: m.description,
    status: idx === 0 ? 'in_progress' : 'pending',
  }));

  const { data: milestones } = await supabase
    .from('project_milestones')
    .insert(milestoneRows)
    .select('*');

  await supabase.from('activity_logs').insert({
    student_id: studentId,
    action: 'project_added',
    entity_type: 'project',
    entity_id: project.id,
    metadata: { title: project.title },
  });

  return { ...project, milestones: milestones ?? [] };
}

export async function updateProject(
  studentId: string,
  projectId: string,
  updates: {
    github_url?: string | null;
    demo_url?: string | null;
    notes?: string | null;
    status?: 'active' | 'completed';
    completion_evidence?: string | null;
  }
) {
  const payload: Record<string, unknown> = { ...updates };
  if (updates.status === 'completed') {
    payload.completed_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from('projects')
    .update(payload)
    .eq('id', projectId)
    .eq('student_id', studentId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(`Failed to update project: ${error?.message ?? 'Not found'}`);
  }

  if (updates.status === 'completed') {
    await supabase.from('activity_logs').insert({
      student_id: studentId,
      action: 'project_completed',
      entity_type: 'project',
      entity_id: data.id,
      metadata: { title: data.title, github_url: data.github_url },
    });
  }

  return data;
}

export async function updateProjectMilestone(
  studentId: string,
  projectId: string,
  milestoneId: string,
  status: 'pending' | 'in_progress' | 'completed',
  evidence?: string
) {
  const { data, error } = await supabase
    .from('project_milestones')
    .update({
      status,
      evidence: evidence ?? null,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', milestoneId)
    .eq('project_id', projectId)
    .eq('student_id', studentId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(`Failed to update milestone: ${error?.message ?? 'Not found'}`);
  }

  return data;
}
