import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  completeExperiment,
  confirmCareerGoal,
  getDiscoverySuggestions,
  getExplorationReport,
  listExperiments,
  startExperiment,
} from '../services/discover.service.js';

export const discoverRouter = Router();

discoverRouter.use(authMiddleware);

discoverRouter.get('/discovery/suggestions', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getDiscoverySuggestions(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

const confirmGoalSchema = z.object({
  title: z.string().trim().min(2).max(120),
  required_skills: z.array(z.string().trim().min(1)).default([]),
  reason: z.string().trim().max(500).optional(),
});

discoverRouter.post(
  '/discovery/goal',
  validateBody(confirmGoalSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { title, required_skills, reason } = req.body as z.infer<typeof confirmGoalSchema>;
      const data = await confirmCareerGoal(
        req.authenticatedStudentId!,
        title,
        required_skills,
        reason
      );
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

discoverRouter.get('/discovery/experiments', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await listExperiments(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

discoverRouter.post(
  '/discovery/experiments/:experimentId/start',
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await startExperiment(
        req.authenticatedStudentId!,
        String(req.params.experimentId)
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

const completeExperimentSchema = z.object({
  reflection_answers: z.record(z.string(), z.string()),
  interest_rating: z.number().int().min(1).max(5),
});

discoverRouter.post(
  '/discovery/experiments/:experimentId/complete',
  validateBody(completeExperimentSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { reflection_answers, interest_rating } = req.body as z.infer<
        typeof completeExperimentSchema
      >;
      const data = await completeExperiment(
        req.authenticatedStudentId!,
        String(req.params.experimentId),
        reflection_answers,
        interest_rating
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

discoverRouter.get('/discovery/report', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getExplorationReport(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});
