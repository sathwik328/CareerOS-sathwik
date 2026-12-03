import type { Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  createDemoStudent,
  getStudentWithProfile,
  updateStudentProfile,
} from '../services/students.service.js';
import type {
  CreateStudentInput,
  UpdateStudentProfileInput,
} from '../schemas/student.schema.js';

export async function createStudentHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as CreateStudentInput;
    const result = await createDemoStudent(body.display_name);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getStudentHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    if (req.authenticatedStudentId !== id) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You do not have access to this student record.' },
      });
      return;
    }

    const result = await getStudentWithProfile(id);
    if (!result) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Student not found.' },
      });
      return;
    }

    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function updateStudentHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    if (req.authenticatedStudentId !== id) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You cannot modify another student record.' },
      });
      return;
    }

    const body = req.body as UpdateStudentProfileInput;
    const result = await updateStudentProfile(id, body);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
