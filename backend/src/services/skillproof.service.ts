import { supabase } from '../config/db.js';

export type SkillStage = 'interested' | 'learning' | 'practiced' | 'demonstrated';

export async function getSkillPassport(studentId: string) {
  const { data: skills, error } = await supabase
    .from('student_skills')
    .select('*')
    .eq('student_id', studentId)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch skills: ${error.message}`);

  const { data: evidence, error: evErr } = await supabase
    .from('skill_evidence')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });

  if (evErr) throw new Error(`Failed to fetch skill evidence: ${evErr.message}`);

  const { data: goal } = await supabase
    .from('career_goals')
    .select('title, required_skills')
    .eq('student_id', studentId)
    .eq('status', 'confirmed')
    .maybeSingle();

  const evMap = new Map<string, typeof evidence>();
  for (const ev of evidence ?? []) {
    const list = evMap.get(ev.skill_id) ?? [];
    list.push(ev);
    evMap.set(ev.skill_id, list);
  }

  const recordedNames = new Set((skills ?? []).map((s) => s.skill_name.toLowerCase()));
  const missingForGoal = (goal?.required_skills ?? []).filter(
    (r: string) => !recordedNames.has(r.toLowerCase())
  );

  return {
    disclaimer:
      'SkillProof is a personal evidence-backed progression passport, not an official or accredited certification.',
    career_goal: goal?.title ?? null,
    missing_for_goal: missingForGoal,
    skills: (skills ?? []).map((s) => ({
      ...s,
      evidence: evMap.get(s.id) ?? [],
    })),
  };
}

export async function submitSkillEvidence(
  studentId: string,
  input: {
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
  }
) {
  if (
    input.target_stage === 'demonstrated' &&
    !input.reference_url &&
    (!input.notes || input.notes.trim().length < 10)
  ) {
    throw new Error(
      'Demonstrated stage requires a reference URL or detailed evidence notes (at least 10 characters).'
    );
  }

  const verificationStatus =
    input.target_stage === 'interested'
      ? 'unverified'
      : input.reference_url
      ? 'evidence_backed'
      : 'self_submitted';

  const reasonMap: Record<SkillStage, string> = {
    interested: 'Student expressed interest in learning this skill.',
    learning: `Currently learning via: ${input.title}`,
    practiced: `Practiced through: ${input.title}`,
    demonstrated: `Demonstrated with evidence: ${input.title}`,
  };

  const { data: skill, error: sErr } = await supabase
    .from('student_skills')
    .upsert(
      {
        student_id: studentId,
        skill_name: input.skill_name.trim(),
        stage: input.target_stage,
        reason: reasonMap[input.target_stage],
        verification_status: verificationStatus,
        source_type: input.evidence_type,
      },
      { onConflict: 'student_id,skill_name' }
    )
    .select('*')
    .single();

  if (sErr || !skill) {
    throw new Error(`Failed to update skill: ${sErr?.message}`);
  }

  const { data: evidence, error: eErr } = await supabase
    .from('skill_evidence')
    .insert({
      student_id: studentId,
      skill_id: skill.id,
      evidence_type: input.evidence_type,
      title: input.title,
      reference_url: input.reference_url ?? null,
      notes: input.notes ?? null,
      target_stage: input.target_stage,
    })
    .select('*')
    .single();

  if (eErr) {
    throw new Error(`Failed to record skill evidence: ${eErr.message}`);
  }

  await supabase.from('activity_logs').insert({
    student_id: studentId,
    action: 'skill_evidence_submitted',
    entity_type: 'student_skill',
    entity_id: skill.id,
    metadata: { skill_name: skill.skill_name, stage: skill.stage },
  });

  return { skill, evidence };
}
