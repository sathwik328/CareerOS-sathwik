import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  generateLearningTasks,
  getSkillGapAnalysis,
  listLearningTasks,
  updateLearningTask,
} from '../services/learning.service.js';

export const learningRouter = Router();
learningRouter.use(authMiddleware);

learningRouter.get('/learning/skill-gap', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getSkillGapAnalysis(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

learningRouter.get('/learning/tasks', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await listLearningTasks(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

learningRouter.post('/learning/generate', async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await generateLearningTasks(req.authenticatedStudentId!);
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

const updateTaskSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed']),
  submission_notes: z.string().trim().max(500).optional(),
});

learningRouter.patch(
  '/learning/tasks/:taskId',
  validateBody(updateTaskSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { status, submission_notes } = req.body as z.infer<typeof updateTaskSchema>;
      const data = await updateLearningTask(
        req.authenticatedStudentId!,
        String(req.params.taskId),
        status,
        submission_notes
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
