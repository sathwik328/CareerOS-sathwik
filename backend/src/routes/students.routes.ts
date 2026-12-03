import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { createStudentLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import {
  createStudentSchema,
  updateStudentProfileSchema,
} from '../schemas/student.schema.js';
import {
  createStudentHandler,
  getStudentHandler,
  updateStudentHandler,
} from '../controllers/students.controller.js';

export const studentsRouter = Router();

studentsRouter.post(
  '/students',
  createStudentLimiter,
  validateBody(createStudentSchema),
  createStudentHandler
);

studentsRouter.get('/students/:id', authMiddleware, getStudentHandler);

studentsRouter.patch(
  '/students/:id',
  authMiddleware,
  validateBody(updateStudentProfileSchema),
  updateStudentHandler
);
