import { Router } from 'express';
import { supabase } from '../config/db.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  try {
    const { error } = await supabase.from('students').select('id').limit(1);
    if (error) {
      res.status(503).json({
        success: false,
        error: { code: 'DB_UNAVAILABLE', message: 'Database connection failed.' },
      });
      return;
    }
    res.status(200).json({
      success: true,
      data: { status: 'ok', db: 'connected' },
    });
  } catch {
    res.status(503).json({
      success: false,
      error: { code: 'DB_UNAVAILABLE', message: 'Database connection failed.' },
    });
  }
});
