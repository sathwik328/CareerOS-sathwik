import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  getSkillPassport,
  submitSkillEvidence,
} from '../services/skillproof.service.js';

export const skillproofRouter = Router();
skillproofRouter.use(authMiddleware);

skillproofRouter.get('/skills/passport', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getSkillPassport(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

const submitEvidenceSchema = z.object({
  skill_name: z.string().trim().min(1).max(80),
  evidence_type: z.enum([
    'learning_task',
    'project_milestone',
    'completed_project',
    'practical_exercise',
    'assessment',
  ]),
  title: z.string().trim().min(2).max(160),
  reference_url: z.string().url().optional(),
  notes: z.string().trim().max(500).optional(),
  target_stage: z.enum(['interested', 'learning', 'practiced', 'demonstrated']),
});

skillproofRouter.post(
  '/skills/evidence',
  validateBody(submitEvidenceSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await submitSkillEvidence(
        req.authenticatedStudentId!,
        req.body as z.infer<typeof submitEvidenceSchema>
      );
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
