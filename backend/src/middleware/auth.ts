import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { supabase } from '../config/db.js';

export interface AuthenticatedRequest extends Request {
  authenticatedStudentId?: string;
  sessionTokenHash?: string;
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing or invalid Authorization header.' },
    });
    return;
  }

  const rawToken = authHeader.slice('Bearer '.length).trim();
  if (!rawToken || rawToken.length < 32) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid session token.' },
    });
    return;
  }

  const tokenHash = hashSessionToken(rawToken);

  try {
    const { data, error } = await supabase
      .from('student_sessions')
      .select('student_id, expires_at, revoked_at')
      .eq('token_hash', tokenHash)
      .maybeSingle();

    if (error) {
      res.status(503).json({
        success: false,
        error: { code: 'DATABASE_ERROR', message: 'Unable to verify session.' },
      });
      return;
    }

    if (!data || data.revoked_at !== null || new Date(data.expires_at) <= new Date()) {
      res.status(401).json({
        success: false,
        error: { code: 'SESSION_INVALID', message: 'Session is expired or revoked.' },
      });
      return;
    }

    req.authenticatedStudentId = data.student_id;
    req.sessionTokenHash = tokenHash;
    next();
  } catch {
    res.status(503).json({
      success: false,
      error: { code: 'DATABASE_ERROR', message: 'Unable to verify session.' },
    });
  }
}
