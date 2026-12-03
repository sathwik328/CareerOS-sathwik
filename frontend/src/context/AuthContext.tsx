import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Student, StudentProfile } from '../types/student';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  ApiError,
} from '../api/client';
import {
  createDemoStudent,
  getStudentProfile,
  loginWithEmail,
  logoutSession,
  signupWithEmail,
  updateStudentProfile,
} from '../api/students';

interface AuthContextValue {
  student: Student | null;
  profile: StudentProfile | null;
  loading: boolean;
  error: string | null;
  signup: (input: {
    email: string;
    password: string;
    confirm_password: string;
    display_name?: string;
  }) => Promise<void>;
  login: (input: { email: string; password: string }) => Promise<void>;
  startJourney: (displayName?: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveProfile: (updates: Partial<StudentProfile> & { display_name?: string }) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const STUDENT_ID_HINT_KEY = 'careeros_student_id_hint';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const restoreSession = useCallback(async () => {
    const token = getStoredToken();
    const studentId = localStorage.getItem(STUDENT_ID_HINT_KEY);

    if (!token || !studentId) {
      setLoading(false);
      return;
    }

    try {
      const data = await getStudentProfile(studentId);
      setStudent(data.student);
      setProfile(data.profile);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        clearStoredToken();
        localStorage.removeItem(STUDENT_ID_HINT_KEY);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to restore session.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const signup = async (input: {
    email: string;
    password: string;
    confirm_password: string;
    display_name?: string;
  }) => {
    setError(null);
    setLoading(true);
    try {
      const data = await signupWithEmail(input);
      setStoredToken(data.sessionToken);
      localStorage.setItem(STUDENT_ID_HINT_KEY, data.student.id);
      setStudent(data.student);
      setProfile(data.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const login = async (input: { email: string; password: string }) => {
    setError(null);
    setLoading(true);
    try {
      const data = await loginWithEmail(input);
      setStoredToken(data.sessionToken);
      localStorage.setItem(STUDENT_ID_HINT_KEY, data.student.id);
      setStudent(data.student);
      setProfile(data.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid credentials.');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const startJourney = async (displayName?: string) => {
    setError(null);
    setLoading(true);
    try {
      const data = await createDemoStudent(displayName);
      setStoredToken(data.sessionToken);
      localStorage.setItem(STUDENT_ID_HINT_KEY, data.student.id);
      setStudent(data.student);
      setProfile(data.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start journey.');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (!student) return;
    const data = await getStudentProfile(student.id);
    setStudent(data.student);
    setProfile(data.profile);
  };

  const saveProfile = async (
    updates: Partial<StudentProfile> & { display_name?: string }
  ) => {
    if (!student) return;
    setError(null);
    const data = await updateStudentProfile(student.id, updates);
    setStudent(data.student);
    setProfile(data.profile);
  };

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await logoutSession();
      }
    } catch {
      // Even if token was already expired/revoked, clear client handle
    } finally {
      clearStoredToken();
      localStorage.removeItem(STUDENT_ID_HINT_KEY);
      setStudent(null);
      setProfile(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        student,
        profile,
        loading,
        error,
        signup,
        login,
        startJourney,
        refreshProfile,
        saveProfile,
        logout,
        clearError: () => setError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
