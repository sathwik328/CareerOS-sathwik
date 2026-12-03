import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, hashSessionToken, type AuthenticatedRequest } from '../middleware/auth.js';
import { createStudentLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { revokeSession } from '../services/students.service.js';
import { supabase } from '../config/db.js';

export const authRouter = Router();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const signupSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email('Please enter a valid email address.')
      .refine((v) => v.toLowerCase().endsWith('@gmail.com'), {
        message: 'Please use a valid @gmail.com address.',
      }),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirm_password: z.string(),
    display_name: z.string().trim().min(1).max(80).optional(),
  })
  .refine((d) => d.password === d.confirm_password, {
    message: 'Passwords do not match.',
    path: ['confirm_password'],
  });

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

authRouter.post(
  '/auth/signup',
  createStudentLimiter,
  validateBody(signupSchema),
  async (req, res, next) => {
    try {
      const { email, password, display_name } = req.body as z.infer<typeof signupSchema>;
      const normalizedEmail = email.toLowerCase();

      const { data: existing } = await supabase
        .from('students')
        .select('id')
        .eq('email', normalizedEmail)
        .maybeSingle();

      if (existing) {
        res.status(409).json({
          success: false,
          error: { code: 'EMAIL_EXISTS', message: 'An account with this Gmail address already exists.' },
        });
        return;
      }

      const passwordHash = hashPassword(password);
      const { data: student, error: sErr } = await supabase
        .from('students')
        .insert({
          email: normalizedEmail,
          display_name: display_name || normalizedEmail.split('@')[0],
          auth_type: 'demo',
          password_hash: passwordHash,
        })
        .select('id, email, display_name, auth_type, created_at, updated_at')
        .single();

      if (sErr || !student) {
        throw new Error(`Failed to create account: ${sErr?.message}`);
      }

      const { data: profile, error: pErr } = await supabase
        .from('student_profiles')
        .insert({ student_id: student.id })
        .select('*')
        .single();

      if (pErr || !profile) {
        throw new Error(`Failed to initialize profile: ${pErr?.message}`);
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashSessionToken(rawToken);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      await supabase.from('student_sessions').insert({
        student_id: student.id,
        token_hash: tokenHash,
        expires_at: expiresAt,
      });

      res.status(201).json({
        success: true,
        data: { student, profile, sessionToken: rawToken },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/auth/login',
  createStudentLimiter,
  validateBody(loginSchema),
  async (req, res, next) => {
    try {
      const { email, password } = req.body as z.infer<typeof loginSchema>;
      const normalizedEmail = email.toLowerCase();

      const { data: student } = await supabase
        .from('students')
        .select('*')
        .eq('email', normalizedEmail)
        .maybeSingle();

      if (!student || !student.password_hash || !verifyPassword(password, student.password_hash)) {
        res.status(401).json({
          success: false,
          error: { code: 'INVALID_CREDENTIALS', message: 'Invalid Gmail address or password.' },
        });
        return;
      }

      const { data: profile } = await supabase
        .from('student_profiles')
        .select('*')
        .eq('student_id', student.id)
        .single();

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashSessionToken(rawToken);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      await supabase.from('student_sessions').insert({
        student_id: student.id,
        token_hash: tokenHash,
        expires_at: expiresAt,
      });

      const { password_hash: _, ...safeStudent } = student;
      res.status(200).json({
        success: true,
        data: { student: safeStudent, profile, sessionToken: rawToken },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post('/auth/logout', authMiddleware, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.sessionTokenHash) {
      await revokeSession(req.sessionTokenHash);
    }
    res.status(200).json({ success: true, data: { loggedOut: true } });
  } catch (err) {
    next(err);
  }
});
