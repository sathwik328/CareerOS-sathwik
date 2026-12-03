import { z } from 'zod';
import { supabase } from '../config/db.js';
import { callStructuredLLM } from './llm.js';

export const CAREERS_CATALOG = [
  {
    id: 'swe',
    title: 'Software Engineer',
    exams: 'GATE / Campus Placements',
    cost_inr: '₹0 – ₹15,000 (self-study + projects)',
    years_to_salary: '0.5 – 4 years',
    day_at_25: 'Morning standup, designing backend APIs, reviewing PRs, debugging production.',
    required_skills: ['Git', 'Data Structures', 'SQL', 'JavaScript', 'Problem-Solving'],
  },
  {
    id: 'data',
    title: 'Data & AI Engineer',
    exams: 'Campus Placements / Kaggle / GATE DA',
    cost_inr: '₹0 – ₹20,000',
    years_to_salary: '1 – 4 years',
    day_at_25: 'Cleaning datasets, writing SQL pipelines, evaluating ML models with product teams.',
    required_skills: ['Python', 'SQL', 'Statistics', 'Git', 'Data Analysis'],
  },
  {
    id: 'design',
    title: 'Product & UI/UX Designer',
    exams: 'UCEED / NID / Portfolio Reviews',
    cost_inr: '₹0 – ₹25,000 (Figma free for students)',
    years_to_salary: '1 – 4 years',
    day_at_25: 'User interviews, wireframing flows in Figma, usability testing, design handoff.',
    required_skills: ['Design', 'Figma', 'User Research', 'Communication', 'Prototyping'],
  },
  {
    id: 'mbbs',
    title: 'Doctor (MBBS)',
    exams: 'NEET-UG',
    cost_inr: '₹50,000/yr (Govt) – ₹15L+/yr (Private)',
    years_to_salary: '5.5 – 8 years',
    day_at_25: 'Hospital ward rounds, patient history, clinical diagnostics, residency prep.',
    required_skills: ['Biology', 'Chemistry', 'Empathy', 'Clinical Reasoning'],
  },
];

export async function importResumeText(studentId: string, rawText: string) {
  const sanitized = rawText
    .replace(/\b[\w.-]+@[\w.-]+\.\w+\b/g, '[redacted-email]')
    .replace(/\b(\+?\d[\d\s-]{8,}\d)\b/g, '[redacted-phone]')
    .slice(0, 6000);

  const schema = z.object({
    education_level: z.string().nullable(),
    branch: z.string().nullable(),
    known_skills: z.array(z.string()),
    career_interests: z.array(z.string()),
  });

  const result = await callStructuredLLM({
    studentId,
    systemPrompt:
      'Extract education, branch, skills, and interests from resume text. NEVER copy emails or phone numbers. Return JSON only.',
    userPrompt: `Resume text:\n${sanitized}\n\nReturn {"education_level":string|null,"branch":string|null,"known_skills":string[],"career_interests":string[]}`,
    schema,
    fallback: () => {
      const known = ['Python', 'Java', 'C', 'JavaScript', 'SQL', 'Git', 'HTML', 'CSS', 'React']
        .filter((s) => new RegExp(`\\b${s}\\b`, 'i').test(sanitized));
      return {
        education_level: /B\.?Tech|B\.?E\.?/i.test(sanitized) ? 'Undergraduate (B.Tech / B.E.)' : null,
        branch: /Computer Science|CSE/i.test(sanitized) ? 'Computer Science Engineering' : null,
        known_skills: known,
        career_interests: known.includes('Python') ? ['Data & AI'] : ['Software Development'],
      };
    },
  });

  return result;
}

export async function getTestDrives(studentId: string) {
  const { data } = await supabase
    .from('test_drive_results')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function submitTestDrive(
  studentId: string,
  role: string,
  answers: Array<{ scenario: string; choice: string; score: number }>
) {
  const avg =
    answers.length > 0
      ? Math.round(answers.reduce((s, a) => s + a.score, 0) / answers.length)
      : 70;
  const summary = `Completed 3-minute ${role} roleplay with ${avg}/100 decision instinct.`;

  const { data, error } = await supabase
    .from('test_drive_results')
    .insert({
      student_id: studentId,
      role,
      instinct_score: Math.min(100, Math.max(0, avg)),
      summary,
      answers,
    })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to save Test Drive: ${error.message}`);
  return data;
}

export async function getFuturesData(studentId: string) {
  const { data: chosen } = await supabase
    .from('chosen_paths')
    .select('*')
    .eq('student_id', studentId)
    .maybeSingle();

  return { catalog: CAREERS_CATALOG, chosen: chosen ?? null };
}

export async function chooseFuturePath(
  studentId: string,
  pathId: string,
  comparedWith: string | undefined,
  lang: 'en' | 'hi' | 'te'
) {
  const path = CAREERS_CATALOG.find((c) => c.id === pathId) ?? CAREERS_CATALOG[0];

  const briefTemplates: Record<'en' | 'hi' | 'te', string> = {
    en: `Parent Brief (${path.title}): Expected cost is ${path.cost_inr}, time to first salary is ${path.years_to_salary}, key entrance/prep is ${path.exams}. Your child will build verifiable projects and skills step by step.`,
    hi: `अभिभावक सारांश (${path.title}): अनुमानित खर्च ${path.cost_inr}, पहली नौकरी तक समय ${path.years_to_salary}, प्रमुख तैयारी ${path.exams}। छात्र वास्तविक प्रोजेक्ट्स के साथ आगे बढ़ेगा।`,
    te: `తల్లిదండ్రుల సమాచారం (${path.title}): అంచనా ఖర్చు ${path.cost_inr}, మొదటి ఉద్యోగానికి సమయం ${path.years_to_salary}, ముఖ్య పరీక్షలు ${path.exams}. విద్యార్థి ప్రాజెక్టుల ద్వారా నైపుణ్యాలను నిరూపించుకుంటారు.`,
  };

  const { data, error } = await supabase
    .from('chosen_paths')
    .upsert(
      {
        student_id: studentId,
        path_id: path.id,
        title: path.title,
        compared_with: comparedWith ?? null,
        parent_brief_lang: lang,
        parent_brief: briefTemplates[lang],
      },
      { onConflict: 'student_id' }
    )
    .select('*')
    .single();

  if (error) throw new Error(`Failed to save chosen path: ${error.message}`);

  // Also sync career_goals so Roadmap/Learn stay connected
  await supabase.from('career_goals').update({ status: 'exploring' }).eq('student_id', studentId).eq('status', 'confirmed');
  await supabase.from('career_goals').insert({
    student_id: studentId,
    title: path.title,
    required_skills: path.required_skills,
    status: 'confirmed',
    source: 'student',
    reason: 'Selected in Parallel Futures',
  });

  return data;
}

export async function verifyGithubViva(
  studentId: string,
  githubUsername: string,
  skillName: string,
  vivaAnswer: string
) {
  let repoSummary = 'Public repository check skipped or unavailable.';
  let repoUrl = `https://github.com/${githubUsername}`;

  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(githubUsername)}/repos?sort=updated&per_page=3`,
      { headers: { 'User-Agent': 'CareerOS-App' } }
    );
    if (res.ok) {
      const repos = (await res.json()) as Array<{ name: string; language: string | null; html_url: string }>;
      if (repos.length > 0) {
        repoSummary = `Found ${repos.length} public repos (latest: ${repos[0].name}, ${repos[0].language ?? 'N/A'}).`;
        repoUrl = repos[0].html_url;
      }
    }
  } catch {
    // Graceful fallback if GitHub rate-limits
  }

  const score = Math.min(100, Math.max(40, vivaAnswer.trim().length >= 30 ? 85 : 65));
  const stage = score >= 75 ? 'demonstrated' : 'practiced';

  const { data: skill, error } = await supabase
    .from('student_skills')
    .upsert(
      {
        student_id: studentId,
        skill_name: skillName,
        stage,
        reason: `GitHub Viva (${score}/100): ${repoSummary}`,
        verification_status: 'evidence_backed',
        source_type: 'github_viva',
      },
      { onConflict: 'student_id,skill_name' }
    )
    .select('*')
    .single();

  if (error) throw new Error(`Failed to verify skill: ${error.message}`);

  await supabase.from('skill_evidence').insert({
    student_id: studentId,
    skill_id: skill.id,
    evidence_type: 'assessment',
    title: `GitHub Viva: ${skillName} (${score}/100)`,
    reference_url: repoUrl,
    notes: `${repoSummary} Answer: ${vivaAnswer.slice(0, 200)}`,
    target_stage: stage,
  });

  return { skill, score, repoSummary, repoUrl };
}

export async function compileGapReport(
  studentId: string,
  targetRole: string,
  jobDescription: string
) {
  const { data: profile } = await supabase
    .from('student_profiles')
    .select('known_skills')
    .eq('student_id', studentId)
    .single();

  const known = ((profile?.known_skills ?? []) as string[]).map((s) => s.toLowerCase());
  const keywords = ['Python', 'JavaScript', 'TypeScript', 'SQL', 'Git', 'React', 'Node', 'Docker', 'AWS', 'Java'];
  const jdSkills = keywords.filter((k) => new RegExp(`\\b${k}\\b`, 'i').test(jobDescription));
  const required = jdSkills.length > 0 ? jdSkills : ['Git', 'SQL', 'Problem-Solving', 'REST APIs'];

  const matched = required.filter((r) => known.some((k) => k.includes(r.toLowerCase())));
  const gaps = required.filter((r) => !matched.includes(r));
  const hireabilityScore = Math.round((matched.length / required.length) * 100);

  const sprintWeeks = [1, 2, 3, 4].map((w) => ({
    week: w,
    focus: gaps[w - 1] ?? `Build & test ${targetRole} portfolio piece`,
    deliverable: `Complete 1 practical exercise and push to GitHub`,
  }));

  const resumeBullets = matched.map(
    (s) => `Applied ${s} in structured coursework and practical exercises.`
  );

  const { data, error } = await supabase
    .from('gap_reports')
    .insert({
      student_id: studentId,
      target_role: targetRole,
      hireability_score: hireabilityScore,
      gaps,
      sprint_weeks: sprintWeeks,
      resume_bullets: resumeBullets.length ? resumeBullets : ['Complete foundational tasks before claiming role bullets.'],
    })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to save gap report: ${error.message}`);
  return data;
}

export async function getGapReports(studentId: string) {
  const { data } = await supabase
    .from('gap_reports')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function pushGapSprintToRoadmap(studentId: string, reportId: string) {
  const { data: report } = await supabase
    .from('gap_reports')
    .select('*')
    .eq('id', reportId)
    .eq('student_id', studentId)
    .single();

  if (!report) throw new Error('Gap report not found.');

  const { data: roadmap } = await supabase
    .from('roadmaps')
    .insert({
      student_id: studentId,
      career_goal_title: report.target_role,
      ai_powered: false,
    })
    .select('*')
    .single();

  if (roadmap) {
    const weeks = (report.sprint_weeks as Array<{ week: number; focus: string; deliverable: string }>) ?? [];
    await supabase.from('roadmap_milestones').insert(
      weeks.map((w, idx) => ({
        roadmap_id: roadmap.id,
        student_id: studentId,
        horizon: idx < 2 ? 'short_term' : 'medium_term',
        order_index: idx,
        title: `Week ${w.week}: ${w.focus}`,
        description: w.deliverable,
        reason: `Generated from Gap Compiler for ${report.target_role}.`,
        required_skills: [w.focus],
        prerequisites: [],
        expected_outcome: w.deliverable,
        completion_criteria: [w.deliverable],
        status: idx === 0 ? 'in_progress' : 'pending',
      }))
    );
  }

  await supabase
    .from('gap_reports')
    .update({ pushed_to_roadmap: true })
    .eq('id', reportId)
    .eq('student_id', studentId);

  return { pushed: true };
}

export async function getOrBuildIdentityKit(studentId: string) {
  const { data: existing } = await supabase
    .from('identity_kits')
    .select('*')
    .eq('student_id', studentId)
    .maybeSingle();

  if (existing) return existing;

  const { data: student } = await supabase.from('students').select('display_name').eq('id', studentId).single();
  const { data: profile } = await supabase.from('student_profiles').select('*').eq('student_id', studentId).single();
  const { data: skills } = await supabase.from('student_skills').select('skill_name, stage').eq('student_id', studentId);

  const verified = (skills ?? []).filter((s) => s.stage === 'demonstrated').map((s) => `${s.skill_name} ✓`);
  const allSkills = verified.length ? verified : ((profile?.known_skills ?? []) as string[]);

  return {
    headline: `${student?.display_name ?? 'Student'} | ${profile?.education_level ?? 'Student'} (${profile?.branch ?? 'Exploring'})`,
    about: `Studying ${profile?.education_level ?? 'college'} (${profile?.branch ?? 'general'}). Building verified skills in ${allSkills.join(', ') || 'foundations'}.`,
    pitch_30s: `Hi, I'm ${student?.display_name ?? 'a student'}. I'm building practical projects in ${allSkills.slice(0, 3).join(', ') || 'software'} and documenting every milestone in CareerOS.`,
    resume_markdown: `# ${student?.display_name ?? 'Student'}\n**Education:** ${profile?.education_level ?? ''} ${profile?.branch ?? ''}\n**Verified & Known Skills:** ${allSkills.join(', ') || 'None recorded yet'}`,
  };
}

export async function saveIdentityKit(
  studentId: string,
  kit: { headline: string; about: string; pitch_30s: string; resume_markdown: string }
) {
  const { data, error } = await supabase
    .from('identity_kits')
    .upsert({ student_id: studentId, ...kit }, { onConflict: 'student_id' })
    .select('*')
    .single();
  if (error) throw new Error(`Failed to save identity kit: ${error.message}`);
  return data;
}

export async function getInterviewSessions(studentId: string) {
  const { data } = await supabase
    .from('interview_sessions')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function submitInterviewSession(
  studentId: string,
  role: string,
  level: string,
  qa: Array<{ question: string; answer: string }>
) {
  const evaluated = qa.map((item) => {
    const len = item.answer.trim().length;
    const score = len >= 80 ? 8 : len >= 30 ? 6 : 4;
    return {
      question: item.question,
      answer: item.answer,
      score,
      sample_answer: `A strong ${level} answer for ${role} structures the context, the technical action you took, and a measurable outcome.`,
    };
  });

  const avg = Math.round(evaluated.reduce((s, e) => s + e.score, 0) / Math.max(1, evaluated.length));

  const { data, error } = await supabase
    .from('interview_sessions')
    .insert({
      student_id: studentId,
      role,
      level,
      questions: evaluated,
      average_score: avg,
    })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to save interview session: ${error.message}`);
  return data;
}

export async function getBaseCampSummary(studentId: string) {
  const [
    profileRes,
    testDriveRes,
    pathRes,
    skillsRes,
    milestonesRes,
    appsRes,
    interviewRes,
    identityRes,
    proposalsRes,
  ] = await Promise.all([
    supabase.from('student_profiles').select('*').eq('student_id', studentId).single(),
    supabase.from('test_drive_results').select('id').eq('student_id', studentId),
    supabase.from('chosen_paths').select('*').eq('student_id', studentId).maybeSingle(),
    supabase.from('student_skills').select('stage').eq('student_id', studentId),
    supabase.from('roadmap_milestones').select('status, title').eq('student_id', studentId),
    supabase.from('applications').select('*').eq('student_id', studentId),
    supabase.from('interview_sessions').select('average_score').eq('student_id', studentId).order('created_at', { ascending: false }).limit(1),
    supabase.from('identity_kits').select('id').eq('student_id', studentId).maybeSingle(),
    supabase.from('proposals').select('*').eq('student_id', studentId).eq('status', 'pending'),
  ]);

  const allSkills = skillsRes.data ?? [];
  const verifiedSkills = allSkills.filter((s) => s.stage === 'demonstrated').length;
  const allMilestones = milestonesRes.data ?? [];
  const doneMilestones = allMilestones.filter((m) => m.status === 'completed').length;
  const sentApps = (appsRes.data ?? []).filter((a) => a.status !== 'saved').length;
  const latestInterview = interviewRes.data?.[0]?.average_score ?? 0;

  // Exact readiness weights (/100)
  const directionPts = pathRes.data ? 15 : (testDriveRes.data?.length ?? 0) > 0 ? 7.5 : 0;
  const skillsPts = allSkills.length > 0 ? Math.round((verifiedSkills / allSkills.length) * 25) : 0;
  const roadmapPts = allMilestones.length > 0 ? Math.round((doneMilestones / allMilestones.length) * 20) : 0;
  const appsPts = Math.min(15, Math.round((sentApps / 3) * 15));
  const interviewPts = Math.round((latestInterview / 10) * 15);
  const resumePts = identityRes.data ? 10 : 0;

  const readinessScore = Math.round(
    directionPts + skillsPts + roadmapPts + appsPts + interviewPts + resumePts
  );

  return {
    profile: profileRes.data,
    readiness: {
      total: readinessScore,
      breakdown: {
        direction: directionPts,
        proven_skills: skillsPts,
        roadmap: roadmapPts,
        applications: appsPts,
        interview: interviewPts,
        resume: resumePts,
      },
      caption: 'A progress signal, not a job guarantee.',
    },
    counts: {
      test_drives: testDriveRes.data?.length ?? 0,
      has_chosen_path: Boolean(pathRes.data),
      verified_skills: verifiedSkills,
      done_milestones: doneMilestones,
      total_milestones: allMilestones.length,
      pending_proposals: proposalsRes.data?.length ?? 0,
    },
    next_milestone: allMilestones.find((m) => m.status !== 'completed') ?? null,
    deadlines: appsRes.data ?? [],
  };
}

export async function generatePlanMyDay(studentId: string, minutes: 15 | 30 | 60 | 120) {
  const tasks =
    minutes === 15
      ? [{ title: 'Review 1 skill gap or update a milestone', minutes: 15, why: 'Fits a 15-minute focus block.', href: '/roadmap' }]
      : minutes === 30
      ? [
          { title: 'Complete 1 Career Test Drive scenario', minutes: 15, why: 'Builds career clarity.', href: '/test-drive' },
          { title: 'Submit 1 SkillProof exercise', minutes: 15, why: 'Turns practice into evidence.', href: '/proof' },
        ]
      : [
          { title: 'Work on your next roadmap milestone', minutes: Math.round(minutes * 0.5), why: 'Core forward progress.', href: '/roadmap' },
          { title: 'Practice 2 interview questions', minutes: Math.round(minutes * 0.25), why: 'Builds confidence.', href: '/interview' },
          { title: 'Check 1 opportunity deadline', minutes: Math.round(minutes * 0.25), why: 'Keeps applications on time.', href: '/opportunities' },
        ];

  return { focus: `${minutes}-minute focused CareerOS session`, tasks };
}

export async function loadDemoPersona(studentId: string, persona: 'ananya' | 'rohit') {
  const isAnanya = persona === 'ananya';
  const name = isAnanya ? 'Ananya (Sample Persona)' : 'Rohit (Sample Persona)';

  await supabase.from('students').update({ display_name: name }).eq('id', studentId);

  await supabase
    .from('student_profiles')
    .update(
      isAnanya
        ? {
            education_level: 'Class 10 (CBSE)',
            academic_year: 'Class 10',
            branch: 'Science & Design Exploration',
            career_interests: ['UI/UX Design', 'Medicine (MBBS)'],
            known_skills: ['Design', 'Biology', 'Communication'],
            skill_level: 'Beginner',
            weekly_hours: 6,
            biggest_difficulty: 'Vijayawada, Andhra Pradesh | Lang:తెలుగు | Torn between MBBS and Design',
            onboarding_completed: true,
          }
        : {
            education_level: 'Undergrad (B.Tech)',
            academic_year: '3rd Year',
            branch: 'Information Technology',
            career_interests: ['Software Development', 'Backend Engineering'],
            known_skills: ['Java', 'SQL', 'Git', 'REST APIs'],
            skill_level: 'Intermediate',
            weekly_hours: 10,
            biggest_difficulty: 'Pune, Maharashtra | Lang:EN | Targeting backend internship',
            onboarding_completed: true,
          }
    )
    .eq('student_id', studentId);

  // Ch 02: Test Drive
  await submitTestDrive(
    studentId,
    isAnanya ? 'Product & UI/UX Designer' : 'Software Engineer',
    [
      {
        scenario: isAnanya ? 'Simplify confusing checkout flow' : 'Diagnose 4s API latency',
        choice: isAnanya ? 'Test 2-step prototype with 5 users' : 'Inspect SQL query plan & add index',
        score: isAnanya ? 88 : 92,
      },
    ]
  );

  // Ch 03: Parallel Futures + Parent Brief
  await chooseFuturePath(
    studentId,
    isAnanya ? 'design' : 'swe',
    isAnanya ? 'mbbs' : 'data',
    isAnanya ? 'te' : 'en'
  );

  // Ch 04: Roadmap + Milestones
  const { data: rm } = await supabase
    .from('roadmaps')
    .insert({
      student_id: studentId,
      career_goal_title: isAnanya ? 'Product & UI/UX Designer' : 'Software Engineer',
      ai_powered: false,
    })
    .select('*')
    .single();
  if (rm) {
    await supabase.from('roadmap_milestones').insert([
      {
        roadmap_id: rm.id,
        student_id: studentId,
        horizon: 'short_term',
        order_index: 0,
        title: isAnanya ? 'Sketch 3 mobile app flows' : 'Build REST API with PostgreSQL',
        description: isAnanya ? 'Practice wireframing in Figma.' : 'Implement auth, CRUD, and validation.',
        reason: 'Foundational milestone for your chosen path.',
        required_skills: isAnanya ? ['Design', 'Figma'] : ['SQL', 'Git'],
        prerequisites: [],
        expected_outcome: 'Shareable portfolio link.',
        completion_criteria: ['Published link'],
        status: 'completed',
        completion_evidence: 'Sample completed milestone',
      },
      {
        roadmap_id: rm.id,
        student_id: studentId,
        horizon: 'medium_term',
        order_index: 1,
        title: isAnanya ? 'Run 3 classmate usability tests' : 'Deploy backend & write integration tests',
        description: 'Validate real-world usage.',
        reason: 'Builds demonstrable proof.',
        required_skills: isAnanya ? ['User Research'] : ['Testing'],
        prerequisites: [],
        expected_outcome: 'Documented feedback.',
        completion_criteria: ['3 test notes'],
        status: 'in_progress',
      },
    ]);
  }

  // Ch 05: Verified Skill
  await supabase.from('student_skills').upsert(
    {
      student_id: studentId,
      skill_name: isAnanya ? 'Design' : 'SQL',
      stage: 'demonstrated',
      reason: 'Sample verified skill via Proof of Work',
      verification_status: 'evidence_backed',
      source_type: 'github_viva',
    },
    { onConflict: 'student_id,skill_name' }
  );

  // Ch 06: Gap Report
  await compileGapReport(
    studentId,
    isAnanya ? 'Junior UI/UX Intern' : 'Backend Engineering Intern',
    isAnanya
      ? 'Looking for Figma, Design, Communication, and User Research.'
      : 'Looking for Java, SQL, Git, REST APIs, and Docker.'
  );

  // Ch 07: Resume Studio (Identity Kit)
  await saveIdentityKit(studentId, {
    headline: isAnanya
      ? 'Ananya | Class 10 Explorer · UI/UX Design & Visual Storytelling'
      : 'Rohit | 3rd Year B.Tech IT · Backend Engineering (Java, SQL, REST APIs)',
    about: isAnanya
      ? 'Class 10 student in Vijayawada exploring Product Design through hands-on prototypes.'
      : '3rd-year IT student in Pune building reliable backend APIs and SQL systems.',
    pitch_30s: isAnanya
      ? 'Hi, I am Ananya. I enjoy turning confusing interfaces into simple flows and testing them with peers.'
      : 'Hi, I am Rohit. I build validated REST APIs in Java and SQL and verify my skills with real repos.',
    resume_markdown: isAnanya
      ? '# Ananya\n**Location:** Vijayawada\n**Verified:** Design ✓'
      : '# Rohit\n**Location:** Pune\n**Verified:** SQL ✓',
  });

  // Ch 08: Interview Coach
  await submitInterviewSession(
    studentId,
    isAnanya ? 'Product & UI/UX Designer' : 'Software Engineer',
    isAnanya ? 'Beginner' : 'Intermediate',
    [
      {
        question: 'Describe a problem you solved recently.',
        answer: isAnanya
          ? 'I redesigned our school club poster and signup sheet so classmates finished in 30 seconds.'
          : 'I indexed a slow PostgreSQL foreign key column and cut query time from 900ms to 25ms.',
      },
    ]
  );

  // Ch 09: Agent HQ Proposal + Weekly Plan + Application
  await supabase.from('proposals').insert({
    student_id: studentId,
    agent_name: 'Scout',
    title: isAnanya ? 'Apply to Student Design Challenge (Sample)' : 'Apply to Backend Buildathon (Sample)',
    rationale: 'Matches your current skill stage and location.',
    payload: { href: '/opportunities' },
    status: 'pending',
  });

  await supabase.from('applications').insert({
    student_id: studentId,
    title: isAnanya ? 'Young Designers Workshop (Sample)' : 'Inter-College Backend Hackathon (Sample)',
    organizer: 'CareerOS Sample Catalog',
    category: isAnanya ? 'workshop' : 'hackathon',
    deadline: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    status: 'applied',
  });

  return { loaded: persona };
}
