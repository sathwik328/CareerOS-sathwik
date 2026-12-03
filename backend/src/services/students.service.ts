import crypto from 'crypto';
import { supabase } from '../config/db.js';
import { hashSessionToken } from '../middleware/auth.js';
import type { UpdateStudentProfileInput } from '../schemas/student.schema.js';

const SESSION_DURATION_DAYS = 7;

export async function createDemoStudent(displayName?: string) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data, error } = await supabase.rpc('create_demo_student_with_session', {
    p_display_name: displayName ?? 'Student',
    p_token_hash: tokenHash,
    p_expires_at: expiresAt,
  });

  if (error || !data) {
    throw new Error(`Failed to create student: ${error?.message ?? 'Unknown error'}`);
  }

  return {
    student: data.student,
    profile: data.profile,
    sessionToken: rawToken,
  };
}

export async function getStudentWithProfile(studentId: string) {
  const { data: student, error: studentError } = await supabase
    .from('students')
    .select('*')
    .eq('id', studentId)
    .maybeSingle();

  if (studentError) {
    throw new Error(`Database error fetching student: ${studentError.message}`);
  }
  if (!student) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from('student_profiles')
    .select('*')
    .eq('student_id', studentId)
    .maybeSingle();

  if (profileError) {
    throw new Error(`Database error fetching profile: ${profileError.message}`);
  }

  return { student, profile };
}

export async function updateStudentProfile(
  studentId: string,
  input: UpdateStudentProfileInput
) {
  const { display_name, ...profileFields } = input;

  const { data, error } = await supabase.rpc('update_student_profile_atomic', {
    p_student_id: studentId,
    p_display_name: display_name ?? null,
    p_profile: profileFields,
    p_log_metadata: { updated_fields: Object.keys(input) },
  });

  if (error || !data) {
    throw new Error(`Failed to update profile: ${error?.message ?? 'Unknown error'}`);
  }

  return {
    student: data.student,
    profile: data.profile,
  };
}

export async function revokeSession(tokenHash: string) {
  const { error } = await supabase
    .from('student_sessions')
    .update({ revoked_at: new Date().toISOString() })
    .eq('token_hash', tokenHash)
    .is('revoked_at', null);

  if (error) {
    throw new Error(`Failed to revoke session: ${error.message}`);
  }
}
