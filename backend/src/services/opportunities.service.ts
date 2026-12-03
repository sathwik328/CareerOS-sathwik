import { supabase } from '../config/db.js';

export async function listOpportunities(studentId: string, category?: string) {
  let query = supabase.from('opportunities').select('*').order('created_at', { ascending: false });
  if (category && category !== 'all') {
    query = query.eq('opportunity_type', category);
  }

  const { data: opps, error } = await query;
  if (error) throw new Error(`Failed to fetch opportunities: ${error.message}`);

  const { data: saved } = await supabase
    .from('saved_opportunities')
    .select('opportunity_id')
    .eq('student_id', studentId);

  const savedSet = new Set((saved ?? []).map((s) => s.opportunity_id));

  return (opps ?? []).map((o) => ({
    ...o,
    is_saved: savedSet.has(o.id),
  }));
}

export async function saveOpportunity(studentId: string, opportunityId: string) {
  const { data, error } = await supabase
    .from('saved_opportunities')
    .upsert(
      { student_id: studentId, opportunity_id: opportunityId, status: 'saved' },
      { onConflict: 'student_id,opportunity_id' }
    )
    .select('*')
    .single();

  if (error) throw new Error(`Failed to save opportunity: ${error.message}`);
  return data;
}

export async function unsaveOpportunity(studentId: string, opportunityId: string) {
  const { error } = await supabase
    .from('saved_opportunities')
    .delete()
    .eq('student_id', studentId)
    .eq('opportunity_id', opportunityId);

  if (error) throw new Error(`Failed to remove saved opportunity: ${error.message}`);
}
