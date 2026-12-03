import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  addProjectToWorkspace,
  listStudentProjects,
  recommendProjects,
  updateProject,
  updateProjectMilestone,
} from '../services/projects.service.js';

export const projectsRouter = Router();
projectsRouter.use(authMiddleware);

projectsRouter.get('/projects/recommend', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await recommendProjects(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

projectsRouter.get('/projects', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await listStudentProjects(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

const addProjectSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(5),
  career_field: z.string().min(2),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  required_skills: z.array(z.string()).default([]),
  skills_to_develop: z.array(z.string()).default([]),
  prerequisites: z.array(z.string()).default([]),
  estimated_hours: z.number().int().positive(),
  expected_outcome: z.string().min(5),
  reason: z.string().min(5),
  milestones: z
    .array(z.object({ title: z.string().min(2), description: z.string().default('') }))
    .min(1),
});

projectsRouter.post(
  '/projects',
  validateBody(addProjectSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await addProjectToWorkspace(
        req.authenticatedStudentId!,
        req.body as z.infer<typeof addProjectSchema>
      );
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

const updateProjectSchema = z.object({
  github_url: z.string().url().nullable().optional(),
  demo_url: z.string().url().nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  status: z.enum(['active', 'completed']).optional(),
  completion_evidence: z.string().max(500).nullable().optional(),
});

projectsRouter.patch(
  '/projects/:projectId',
  validateBody(updateProjectSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await updateProject(
        req.authenticatedStudentId!,
        String(req.params.projectId),
        req.body as z.infer<typeof updateProjectSchema>
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

const updateMilestoneSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed']),
  evidence: z.string().max(500).optional(),
});

projectsRouter.patch(
  '/projects/:projectId/milestones/:milestoneId',
  validateBody(updateMilestoneSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { status, evidence } = req.body as z.infer<typeof updateMilestoneSchema>;
      const data = await updateProjectMilestone(
        req.authenticatedStudentId!,
        String(req.params.projectId),
        String(req.params.milestoneId),
        status,
        evidence
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
