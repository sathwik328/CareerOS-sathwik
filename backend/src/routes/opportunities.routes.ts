import { Router } from 'express';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import {
  listOpportunities,
  saveOpportunity,
  unsaveOpportunity,
} from '../services/opportunities.service.js';

export const opportunitiesRouter = Router();
opportunitiesRouter.use(authMiddleware);

opportunitiesRouter.get('/opportunities', async (req: AuthenticatedRequest, res, next) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const data = await listOpportunities(req.authenticatedStudentId!, category);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

opportunitiesRouter.post(
  '/opportunities/:opportunityId/save',
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await saveOpportunity(
        req.authenticatedStudentId!,
        String(req.params.opportunityId)
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

opportunitiesRouter.delete(
  '/opportunities/:opportunityId/save',
  async (req: AuthenticatedRequest, res, next) => {
    try {
      await unsaveOpportunity(
        req.authenticatedStudentId!,
        String(req.params.opportunityId)
      );
      res.status(200).json({ success: true, data: { removed: true } });
    } catch (err) {
      next(err);
    }
  }
);
