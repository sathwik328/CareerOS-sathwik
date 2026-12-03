import { supabase } from '../config/db.js';

export async function getCurrentWeeklyPlan(studentId: string) {
  const { data: plan, error } = await supabase
    .from('weekly_plans')
    .select('*')
    .eq('student_id', studentId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Failed to fetch weekly plan: ${error.message}`);
  if (!plan) return null;

  const { data: tasks } = await supabase
    .from('weekly_plan_tasks')
    .select('*')
    .eq('plan_id', plan.id)
    .eq('student_id', studentId)
    .order('created_at', { ascending: true });

  return { plan, tasks: tasks ?? [] };
}

export async function generateWeeklyPlan(studentId: string) {
  const { data: profile } = await supabase
    .from('student_profiles')
    .select('weekly_hours, skill_level')
    .eq('student_id', studentId)
    .single();

  const availableHours = profile?.weekly_hours ?? 7;

  // Supersede previous active plan (preserving history)
  await supabase
    .from('weekly_plans')
    .update({ status: 'superseded' })
    .eq('student_id', studentId)
    .eq('status', 'active');

  const today = new Date();
  const weekEnd = new Date(today.getTime() + 6 * 24 * 60 * 60 * 1000);

  const learningHours = Math.max(1, Math.floor(availableHours * 0.45));
  const buildingHours = Math.max(1, Math.floor(availableHours * 0.4));
  const explorationHours = Math.max(0.5, availableHours - learningHours - buildingHours);
  const totalPlanned = Number((learningHours + buildingHours + explorationHours).toFixed(1));

  const { data: plan, error: pErr } = await supabase
    .from('weekly_plans')
    .insert({
      student_id: studentId,
      week_start: today.toISOString().slice(0, 10),
      week_end: weekEnd.toISOString().slice(0, 10),
      total_available_hours: availableHours,
      total_planned_hours: totalPlanned,
      status: 'active',
      ai_powered: false,
    })
    .select('*')
    .single();

  if (pErr || !plan) throw new Error(`Failed to create weekly plan: ${pErr?.message}`);

  const taskRows = [
    {
      plan_id: plan.id,
      student_id: studentId,
      category: 'learning',
      title: 'Complete 1 core skill-gap learning task',
      estimated_hours: learningHours,
      completion_criteria: ['Finish practical exercise', 'Mark task complete in Learn & Upskill'],
      reason: `Allocated within your ${availableHours}h/week availability to close skill gaps.`,
      expected_outcome: 'Measurable progress on your next required skill.',
      status: 'pending',
    },
    {
      plan_id: plan.id,
      student_id: studentId,
      category: 'building',
      title: 'Complete 1 project milestone',
      estimated_hours: buildingHours,
      completion_criteria: ['Implement milestone', 'Commit changes to GitHub'],
      reason: 'Turns learned concepts into demonstrable project evidence.',
      expected_outcome: 'Updated project milestone and repository.',
      status: 'pending',
    },
    {
      plan_id: plan.id,
      student_id: studentId,
      category: 'exploration',
      title: 'Explore 1 experiment or relevant opportunity',
      estimated_hours: explorationHours,
      completion_criteria: ['Review eligibility or complete reflection'],
      reason: 'Keeps career direction aligned with real-world opportunities.',
      expected_outcome: 'Saved opportunity or completed experiment reflection.',
      status: 'pending',
    },
  ];

  const { data: tasks } = await supabase
    .from('weekly_plan_tasks')
    .insert(taskRows)
    .select('*');

  return { plan, tasks: tasks ?? [] };
}

export async function updateWeeklyTaskStatus(
  studentId: string,
  taskId: string,
  status: 'pending' | 'in_progress' | 'completed' | 'skipped'
) {
  const { data, error } = await supabase
    .from('weekly_plan_tasks')
    .update({ status })
    .eq('id', taskId)
    .eq('student_id', studentId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(`Failed to update weekly task: ${error?.message ?? 'Not found'}`);
  }
  return data;
}

export async function proposeRecoveryPlan(
  studentId: string,
  reason: string,
  updatedAvailableHours: number
) {
  const current = await getCurrentWeeklyPlan(studentId);
  const incompleteTasks = (current?.tasks ?? []).filter(
    (t) => t.status === 'pending' || t.status === 'in_progress'
  );

  const proposedChanges = incompleteTasks.map((t, idx) => ({
    task_id: t.id,
    title: t.title,
    action: idx === 0 || updatedAvailableHours >= 3 ? 'reschedule' : 'defer_to_next_week',
    new_hours: Math.min(Number(t.estimated_hours), Math.max(1, updatedAvailableHours / Math.max(1, incompleteTasks.length))),
  }));

  const explanation = `Preserved all completed tasks. Adjusted ${incompleteTasks.length} incomplete task(s) to fit your updated ${updatedAvailableHours}h availability due to: ${reason}.`;

  const { data, error } = await supabase
    .from('recovery_plans')
    .insert({
      student_id: studentId,
      original_plan_id: current?.plan.id ?? null,
      reason,
      updated_available_hours: updatedAvailableHours,
      proposed_changes: proposedChanges,
      explanation,
      status: 'proposed',
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(`Failed to create recovery plan: ${error?.message}`);
  return data;
}

export async function approveRecoveryPlan(studentId: string, recoveryId: string) {
  const { data: rec, error } = await supabase
    .from('recovery_plans')
    .update({ status: 'approved' })
    .eq('id', recoveryId)
    .eq('student_id', studentId)
    .select('*')
    .single();

  if (error || !rec) throw new Error(`Failed to approve recovery plan: ${error?.message}`);

  await supabase
    .from('student_profiles')
    .update({ weekly_hours: Math.round(Number(rec.updated_available_hours)) })
    .eq('student_id', studentId);

  return rec;
}
