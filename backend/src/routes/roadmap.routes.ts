import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  completeMilestone,
  generateRoadmap,
  getCurrentRoadmap,
} from '../services/roadmap.service.js';

export const roadmapRouter = Router();
roadmapRouter.use(authMiddleware);

roadmapRouter.get('/roadmaps/current', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getCurrentRoadmap(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

roadmapRouter.post('/roadmaps/generate', async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await generateRoadmap(req.authenticatedStudentId!);
    if ('error_code' in result) {
      res.status(400).json({
        success: false,
        error: { code: result.error_code, message: result.message },
      });
      return;
    }
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

const completeMilestoneSchema = z.object({
  completion_evidence: z.string().trim().min(3, 'Completion evidence is required.').max(500),
});

roadmapRouter.patch(
  '/roadmaps/milestones/:milestoneId/complete',
  validateBody(completeMilestoneSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { completion_evidence } = req.body as z.infer<typeof completeMilestoneSchema>;
      const data = await completeMilestone(
        req.authenticatedStudentId!,
        String(req.params.milestoneId),
        completion_evidence
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
