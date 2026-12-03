import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { supabase } from '../config/db.js';
import {
  chooseFuturePath,
  compileGapReport,
  generatePlanMyDay,
  getBaseCampSummary,
  getFuturesData,
  getGapReports,
  getInterviewSessions,
  getOrBuildIdentityKit,
  getTestDrives,
  importResumeText,
  loadDemoPersona,
  pushGapSprintToRoadmap,
  saveIdentityKit,
  submitInterviewSession,
  submitTestDrive,
  verifyGithubViva,
} from '../services/chapters.service.js';

export const chaptersRouter = Router();
chaptersRouter.use(authMiddleware);

chaptersRouter.post(
  '/resume-import',
  validateBody(
    z
      .object({
        text: z.string().max(50000).optional(),
        pdf_base64: z.string().max(2_800_000).optional(), // ~2 MB decoded
      })
      .refine((d) => (d.text && d.text.trim().length >= 20) || (d.pdf_base64 && d.pdf_base64.length >= 20), {
        message: 'Provide resume text (min 20 chars) or a PDF up to 2 MB.',
      })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { text, pdf_base64 } = req.body as { text?: string; pdf_base64?: string };
      let extracted = text ?? '';
      if (pdf_base64) {
        const buf = Buffer.from(pdf_base64, 'base64');
        if (buf.byteLength > 2 * 1024 * 1024) {
          res.status(400).json({
            success: false,
            error: { code: 'FILE_TOO_LARGE', message: 'PDF must be 2 MB or smaller.' },
          });
          return;
        }
        // Safe in-memory text extraction (file is never written to disk or stored)
        extracted = buf
          .toString('latin1')
          .replace(/[^\x20-\x7E\n]/g, ' ')
          .replace(/\s+/g, ' ');
      }
      const data = await importResumeText(req.authenticatedStudentId!, extracted);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.get('/test-drive', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getTestDrives(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

chaptersRouter.post(
  '/test-drive',
  validateBody(
    z.object({
      role: z.string().min(2),
      answers: z.array(
        z.object({ scenario: z.string(), choice: z.string(), score: z.number().min(0).max(100) })
      ),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { role, answers } = req.body as {
        role: string;
        answers: Array<{ scenario: string; choice: string; score: number }>;
      };
      const data = await submitTestDrive(req.authenticatedStudentId!, role, answers);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.get('/futures', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getFuturesData(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

chaptersRouter.post(
  '/futures',
  validateBody(
    z.object({
      path_id: z.string().min(1),
      compared_with: z.string().optional(),
      lang: z.enum(['en', 'hi', 'te']).default('en'),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { path_id, compared_with, lang } = req.body as {
        path_id: string;
        compared_with?: string;
        lang: 'en' | 'hi' | 'te';
      };
      const data = await chooseFuturePath(req.authenticatedStudentId!, path_id, compared_with, lang);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.post(
  '/proof/github-viva',
  validateBody(
    z.object({
      github_username: z.string().trim().min(1).max(60),
      skill_name: z.string().trim().min(1).max(80),
      viva_answer: z.string().trim().min(5).max(1000),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { github_username, skill_name, viva_answer } = req.body as {
        github_username: string;
        skill_name: string;
        viva_answer: string;
      };
      const data = await verifyGithubViva(
        req.authenticatedStudentId!,
        github_username,
        skill_name,
        viva_answer
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.get('/gap-compiler', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getGapReports(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

chaptersRouter.post(
  '/gap-compiler',
  validateBody(
    z.object({
      target_role: z.string().trim().min(2).max(120),
      job_description: z.string().trim().min(20).max(8000),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { target_role, job_description } = req.body as {
        target_role: string;
        job_description: string;
      };
      const data = await compileGapReport(req.authenticatedStudentId!, target_role, job_description);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.post(
  '/gap-compiler/:reportId/push',
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await pushGapSprintToRoadmap(
        req.authenticatedStudentId!,
        String(req.params.reportId)
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.get('/resume-studio', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getOrBuildIdentityKit(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

chaptersRouter.post(
  '/resume-studio',
  validateBody(
    z.object({
      headline: z.string().min(3).max(200),
      about: z.string().min(5).max(1500),
      pitch_30s: z.string().min(5).max(1000),
      resume_markdown: z.string().min(10).max(8000),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await saveIdentityKit(
        req.authenticatedStudentId!,
        req.body as { headline: string; about: string; pitch_30s: string; resume_markdown: string }
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.get('/interview-coach', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getInterviewSessions(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

chaptersRouter.post(
  '/interview-coach',
  validateBody(
    z.object({
      role: z.string().min(2),
      level: z.string().min(2),
      qa: z.array(z.object({ question: z.string(), answer: z.string() })).min(1),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { role, level, qa } = req.body as {
        role: string;
        level: string;
        qa: Array<{ question: string; answer: string }>;
      };
      const data = await submitInterviewSession(req.authenticatedStudentId!, role, level, qa);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.get('/base-camp', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = await getBaseCampSummary(req.authenticatedStudentId!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

chaptersRouter.post(
  '/base-camp/plan-day',
  validateBody(z.object({ minutes: z.union([z.literal(15), z.literal(30), z.literal(60), z.literal(120)]) })),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { minutes } = req.body as { minutes: 15 | 30 | 60 | 120 };
      const data = await generatePlanMyDay(req.authenticatedStudentId!, minutes);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.get('/applications', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { data } = await supabase
      .from('applications')
      .select('*')
      .eq('student_id', req.authenticatedStudentId!)
      .order('created_at', { ascending: false });
    res.status(200).json({ success: true, data: data ?? [] });
  } catch (err) {
    next(err);
  }
});

chaptersRouter.post(
  '/applications',
  validateBody(
    z.object({
      title: z.string().min(2),
      organizer: z.string().min(2),
      category: z.string().min(2),
      deadline: z.string().nullable().optional(),
      url: z.string().url().nullable().optional(),
      status: z.enum(['saved', 'applied', 'interview', 'offer', 'rejected']).default('saved'),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const body = req.body as Record<string, unknown>;
      const { data, error } = await supabase
        .from('applications')
        .insert({ ...body, student_id: req.authenticatedStudentId! })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.patch(
  '/applications/:id',
  validateBody(
    z.object({
      status: z.enum(['saved', 'applied', 'interview', 'offer', 'rejected']),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { status } = req.body as { status: string };
      const { data, error } = await supabase
        .from('applications')
        .update({ status })
        .eq('id', String(req.params.id))
        .eq('student_id', req.authenticatedStudentId!)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.get('/proposals', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { data } = await supabase
      .from('proposals')
      .select('*')
      .eq('student_id', req.authenticatedStudentId!)
      .order('created_at', { ascending: false });
    res.status(200).json({ success: true, data: data ?? [] });
  } catch (err) {
    next(err);
  }
});

chaptersRouter.post('/agent/weekly-cycle', async (req: AuthenticatedRequest, res, next) => {
  try {
    const sid = req.authenticatedStudentId!;
    const rows = [
      {
        student_id: sid,
        agent_name: 'Explorer',
        title: 'Try 1 Career Test Drive scenario',
        rationale: 'Keeps career fit grounded in hands-on roleplay.',
        payload: { href: '/test-drive' },
        status: 'pending',
      },
      {
        student_id: sid,
        agent_name: 'Planner',
        title: 'Reschedule pending milestone for this week',
        rationale: 'Fits within your recorded weekly availability.',
        payload: { href: '/roadmap' },
        status: 'pending',
      },
      {
        student_id: sid,
        agent_name: 'Scout',
        title: 'Review 1 upcoming opportunity deadline',
        rationale: 'Prevents missing application cutoffs.',
        payload: { href: '/opportunities' },
        status: 'pending',
      },
      {
        student_id: sid,
        agent_name: 'Verifier',
        title: 'Verify 1 skill via GitHub Proof of Work',
        rationale: 'Turns practiced skills into verified passport entries.',
        payload: { href: '/proof' },
        status: 'pending',
      },
      {
        student_id: sid,
        agent_name: 'Advocate',
        title: 'Update Resume Studio 30-second pitch',
        rationale: 'Reflects your latest verified work.',
        payload: { href: '/resume' },
        status: 'pending',
      },
    ];
    const { data, error } = await supabase.from('proposals').insert(rows).select('*');
    if (error) throw new Error(error.message);

    // Optional Telegram notification if configured
    if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
      await fetch(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: process.env.TELEGRAM_CHAT_ID,
            text: `CareerOS Weekly Cycle: 5 new proposals await your approval.`,
          }),
        }
      ).catch(() => {});
    }

    res.status(201).json({ success: true, data: data ?? [] });
  } catch (err) {
    next(err);
  }
});

chaptersRouter.post(
  '/roadmaps/milestones/:milestoneId/miss',
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const sid = req.authenticatedStudentId!;
      const mid = String(req.params.milestoneId);
      const { data: ms } = await supabase
        .from('roadmap_milestones')
        .select('title')
        .eq('id', mid)
        .eq('student_id', sid)
        .single();

      const { data, error } = await supabase
        .from('proposals')
        .insert({
          student_id: sid,
          agent_name: 'Planner',
          title: `Reroute missed milestone: ${ms?.title ?? 'Current milestone'}`,
          rationale: 'Splits the missed milestone into smaller weekly steps without erasing completed work.',
          payload: { type: 'reroute', milestone_id: mid },
          status: 'pending',
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.patch(
  '/proposals/:id',
  validateBody(z.object({ status: z.enum(['approved', 'rejected']) })),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const sid = req.authenticatedStudentId!;
      const { status } = req.body as { status: 'approved' | 'rejected' };
      const { data, error } = await supabase
        .from('proposals')
        .update({ status })
        .eq('id', String(req.params.id))
        .eq('student_id', sid)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Proposal not found');

      if (status === 'approved' && data.payload?.type === 'reroute' && data.payload?.milestone_id) {
        await supabase
          .from('roadmap_milestones')
          .update({ status: 'in_progress' })
          .eq('id', data.payload.milestone_id)
          .eq('student_id', sid);
      }

      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.post(
  '/demo/load',
  validateBody(z.object({ persona: z.enum(['ananya', 'rohit']) })),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { persona } = req.body as { persona: 'ananya' | 'rohit' };
      const data = await loadDemoPersona(req.authenticatedStudentId!, persona);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

chaptersRouter.get('/account/export', async (req: AuthenticatedRequest, res, next) => {
  try {
    const sid = req.authenticatedStudentId!;
    const [student, profile, skills, projects] = await Promise.all([
      supabase.from('students').select('id, email, display_name, created_at').eq('id', sid).single(),
      supabase.from('student_profiles').select('*').eq('student_id', sid).single(),
      supabase.from('student_skills').select('*').eq('student_id', sid),
      supabase.from('projects').select('*').eq('student_id', sid),
    ]);
    res.status(200).json({
      success: true,
      data: {
        student: student.data,
        profile: profile.data,
        skills: skills.data ?? [],
        projects: projects.data ?? [],
      },
    });
  } catch (err) {
    next(err);
  }
});

chaptersRouter.delete('/account', async (req: AuthenticatedRequest, res, next) => {
  try {
    await supabase.from('students').delete().eq('id', req.authenticatedStudentId!);
    res.status(200).json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});
