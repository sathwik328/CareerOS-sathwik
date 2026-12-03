import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  chatWithAgent,
  getAgentHistory,
  updateRecommendationStatus,
} from '../services/agent.service.js';
import {
  approveRecoveryPlan,
  generateWeeklyPlan,
  getCurrentWeeklyPlan,
  proposeRecoveryPlan,
  updateWeeklyTaskStatus,
} from '../services/weekly.service.js';

export const agentRouter = Router();
agentRouter.use(authMiddleware);

const chatSchema = z.object({
  message: z.string().trim().min(1).max(1000),
});

agentRouter.post(
  '/agent/chat',
  validateBody(chatSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { message } = req.body as z.infer<typeof chatSchema>;
      const data = await chatWithAgent(req.authenticatedStudentId!, message);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

agentRouter.get('/agent/history', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getAgentHistory(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

const recStatusSchema = z.object({
  status: z.enum(['approved', 'rejected']),
});

agentRouter.patch(
  '/agent/recommendations/:recommendationId',
  validateBody(recStatusSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { status } = req.body as z.infer<typeof recStatusSchema>;
      const data = await updateRecommendationStatus(
        req.authenticatedStudentId!,
        String(req.params.recommendationId),
        status
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

agentRouter.get('/agent/weekly-plan', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getCurrentWeeklyPlan(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

agentRouter.post('/agent/weekly-plan', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await generateWeeklyPlan(req.authenticatedStudentId!);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

const weeklyTaskSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'skipped']),
});

agentRouter.patch(
  '/agent/weekly-plan/tasks/:taskId',
  validateBody(weeklyTaskSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { status } = req.body as z.infer<typeof weeklyTaskSchema>;
      const data = await updateWeeklyTaskStatus(
        req.authenticatedStudentId!,
        String(req.params.taskId),
        status
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

const recoverySchema = z.object({
  reason: z.string().trim().min(2).max(300),
  updated_available_hours: z.number().min(0).max(168),
});

agentRouter.post(
  '/agent/recovery-plan',
  validateBody(recoverySchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { reason, updated_available_hours } = req.body as z.infer<typeof recoverySchema>;
      const data = await proposeRecoveryPlan(
        req.authenticatedStudentId!,
        reason,
        updated_available_hours
      );
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

agentRouter.post(
  '/agent/recovery-plan/:recoveryId/approve',
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await approveRecoveryPlan(
        req.authenticatedStudentId!,
        String(req.params.recoveryId)
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
