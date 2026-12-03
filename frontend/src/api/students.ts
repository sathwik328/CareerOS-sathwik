import { apiRequest } from './client';
import type { Student, StudentProfile } from '../types/student';

export interface CreateStudentResponse {
  student: Student;
  profile: StudentProfile;
  sessionToken: string;
}

export interface StudentProfileResponse {
  student: Student;
  profile: StudentProfile;
}

export async function signupWithEmail(input: {
  email: string;
  password: string;
  confirm_password: string;
  display_name?: string;
}): Promise<CreateStudentResponse> {
  return apiRequest<CreateStudentResponse>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function loginWithEmail(input: {
  email: string;
  password: string;
}): Promise<CreateStudentResponse> {
  return apiRequest<CreateStudentResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createDemoStudent(displayName?: string): Promise<CreateStudentResponse> {
  return apiRequest<CreateStudentResponse>('/students', {
    method: 'POST',
    body: JSON.stringify(displayName ? { display_name: displayName } : {}),
  });
}

export async function getStudentProfile(studentId: string): Promise<StudentProfileResponse> {
  return apiRequest<StudentProfileResponse>(`/students/${studentId}`);
}

export async function updateStudentProfile(
  studentId: string,
  updates: Partial<StudentProfile> & { display_name?: string }
): Promise<StudentProfileResponse> {
  return apiRequest<StudentProfileResponse>(`/students/${studentId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function logoutSession(): Promise<{ loggedOut: boolean }> {
  return apiRequest<{ loggedOut: boolean }>('/auth/logout', {
    method: 'POST',
  });
}
