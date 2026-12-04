/**
 * Standalone Preview Handler: active ONLY on deployed static hosts (e.g. Vercel)
 * when no VITE_API_URL backend is configured. Localhost always uses the real Express API.
 */
const STORE_KEY = 'careeros_standalone_db_v1';

interface StandaloneState {
  student: {
    id: string;
    email: string | null;
    display_name: string;
    auth_type: 'demo';
    created_at: string;
    updated_at: string;
  };
  profile: {
    id: string;
    student_id: string;
    education_level: string | null;
    academic_year: string | null;
    branch: string | null;
    career_interests: string[];
    known_skills: string[];
    skill_level: string | null;
    has_projects: boolean | null;
    has_hackathon_exp: boolean | null;
    weekly_hours: number | null;
    biggest_difficulty: string | null;
    onboarding_completed: boolean;
    created_at: string;
    updated_at: string;
  };
  testDrives: Array<Record<string, unknown>>;
  chosenPath: Record<string, unknown> | null;
  roadmap: { roadmap: Record<string, unknown>; milestones: Array<Record<string, unknown>> } | null;
  learningTasks: Array<Record<string, unknown>>;
  projects: Array<Record<string, unknown>>;
  skills: Array<Record<string, unknown>>;
  gapReports: Array<Record<string, unknown>>;
  identityKit: Record<string, unknown>;
  interviews: Array<Record<string, unknown>>;
  proposals: Array<Record<string, unknown>>;
  applications: Array<Record<string, unknown>>;
  weeklyPlan: { plan: Record<string, unknown>; tasks: Array<Record<string, unknown>> } | null;
  chat: Array<Record<string, unknown>>;
}

function defaultState(name = 'Student', email: string | null = null): StandaloneState {
  const now = new Date().toISOString();
  const sid = 'standalone-' + Math.random().toString(36).slice(2, 10);
  return {
    student: {
      id: sid,
      email,
      display_name: name,
      auth_type: 'demo',
      created_at: now,
      updated_at: now,
    },
    profile: {
      id: 'prof-' + sid,
      student_id: sid,
      education_level: null,
      academic_year: null,
      branch: null,
      career_interests: [],
      known_skills: [],
      skill_level: 'Beginner',
      has_projects: null,
      has_hackathon_exp: null,
      weekly_hours: 7,
      biggest_difficulty: null,
      onboarding_completed: false,
      created_at: now,
      updated_at: now,
    },
    testDrives: [],
    chosenPath: null,
    roadmap: null,
    learningTasks: [],
    projects: [],
    skills: [],
    gapReports: [],
    identityKit: {
      headline: `${name} | CareerOS Student`,
      about: 'Building verified skills and practical projects in CareerOS.',
      pitch_30s: `Hi, I am ${name}, exploring my career path step by step.`,
      resume_markdown: `# ${name}\n**Status:** Building foundations`,
    },
    interviews: [],
    proposals: [],
    applications: [],
    weeklyPlan: null,
    chat: [],
  };
}

function loadDB(): StandaloneState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw) as StandaloneState;
  } catch {
    // ignore
  }
  const fresh = defaultState();
  saveDB(fresh);
  return fresh;
}

function saveDB(db: StandaloneState) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  } catch {
    // ignore
  }
}

export function handleStandaloneRequest<T>(path: string, options: RequestInit = {}): T {
  const method = (options.method ?? 'GET').toUpperCase();
  const body = options.body ? (JSON.parse(String(options.body)) as Record<string, unknown>) : {};
  let db = loadDB();

  // Auth & Students
  if (path === '/auth/signup' && method === 'POST') {
    db = defaultState(
      String(body.display_name || String(body.email || 'Student').split('@')[0]),
      String(body.email || '')
    );
    saveDB(db);
    return { student: db.student, profile: db.profile, sessionToken: 'standalone-token-' + db.student.id } as T;
  }
  if (path === '/auth/login' && method === 'POST') {
    db.student.email = String(body.email || db.student.email || 'student@gmail.com');
    saveDB(db);
    return { student: db.student, profile: db.profile, sessionToken: 'standalone-token-' + db.student.id } as T;
  }
  if (path === '/students' && method === 'POST') {
    db = defaultState(String(body.display_name || 'Demo Student'), null);
    saveDB(db);
    return { student: db.student, profile: db.profile, sessionToken: 'standalone-token-' + db.student.id } as T;
  }
  if (path === '/auth/logout' && method === 'POST') {
    return { loggedOut: true } as T;
  }
  if (path.startsWith('/students/') && method === 'GET') {
    return { student: db.student, profile: db.profile } as T;
  }
  if (path.startsWith('/students/') && method === 'PATCH') {
    if (body.display_name) db.student.display_name = String(body.display_name);
    db.profile = { ...db.profile, ...body, updated_at: new Date().toISOString() };
    saveDB(db);
    return { student: db.student, profile: db.profile } as T;
  }

  // Demo Personas (Ananya & Rohit)
  if (path === '/demo/load' && method === 'POST') {
    const isAnanya = body.persona === 'ananya';
    db.student.display_name = isAnanya ? 'Ananya Reddy (Sample Persona)' : 'Rohit Kulkarni (Sample Persona)';
    db.profile = {
      ...db.profile,
      education_level: isAnanya ? 'Class 10 (CBSE)' : 'Undergrad (B.Tech)',
      academic_year: isAnanya ? 'Class 10' : '3rd Year',
      branch: isAnanya ? 'Science & Design Exploration' : 'Information Technology',
      career_interests: isAnanya ? ['UI/UX Design', 'Medicine (MBBS)'] : ['Software Development', 'Backend Engineering'],
      known_skills: isAnanya ? ['Design', 'Biology', 'Communication'] : ['Java', 'SQL', 'Git', 'REST APIs'],
      skill_level: isAnanya ? 'Beginner' : 'Intermediate',
      weekly_hours: isAnanya ? 6 : 10,
      onboarding_completed: true,
    };
    db.chosenPath = {
      id: 'cp-1',
      path_id: isAnanya ? 'design' : 'swe',
      title: isAnanya ? 'Product & UI/UX Designer' : 'Software Engineer',
      compared_with: isAnanya ? 'mbbs' : 'data',
      parent_brief_lang: isAnanya ? 'te' : 'en',
      parent_brief: isAnanya
        ? 'తల్లిదండ్రుల సమాచారం (Product & UI/UX Designer): అంచనా ఖర్చు ₹0 – ₹25,000, మొదటి ఉద్యోగానికి సమయం 1 – 4 years.'
        : 'Parent Brief (Software Engineer): Expected cost ₹0 – ₹15,000, time to first salary 0.5 – 4 years.',
    };
    db.testDrives = [
      {
        id: 'td-1',
        role: isAnanya ? 'Product & UI/UX Designer' : 'Software Engineer',
        instinct_score: isAnanya ? 88 : 92,
        summary: 'Completed 3-minute roleplay (Sample Persona).',
        created_at: new Date().toISOString(),
      },
    ];
    db.roadmap = {
      roadmap: { id: 'rm-1', career_goal_title: String(db.chosenPath.title), ai_powered: false, created_at: new Date().toISOString() },
      milestones: [
        {
          id: 'ms-1',
          roadmap_id: 'rm-1',
          horizon: 'short_term',
          order_index: 0,
          title: isAnanya ? 'Sketch 3 mobile app flows' : 'Build REST API with PostgreSQL',
          description: 'Foundational milestone.',
          reason: 'Builds core practical fluency.',
          required_skills: isAnanya ? ['Design'] : ['SQL', 'Git'],
          prerequisites: [],
          expected_outcome: 'Shareable link.',
          completion_criteria: ['Published link'],
          status: 'completed',
          completion_evidence: 'Sample completed milestone',
        },
        {
          id: 'ms-2',
          roadmap_id: 'rm-1',
          horizon: 'medium_term',
          order_index: 1,
          title: isAnanya ? 'Run 3 classmate usability tests' : 'Deploy backend & write 5 tests',
          description: 'Validate real usage.',
          reason: 'Builds demonstrable proof.',
          required_skills: isAnanya ? ['Communication'] : ['Testing'],
          prerequisites: [],
          expected_outcome: 'Documented results.',
          completion_criteria: ['Tests passing'],
          status: 'in_progress',
          completion_evidence: null,
        },
      ],
    };
    db.skills = [
      {
        id: 'sk-1',
        skill_name: isAnanya ? 'Design' : 'SQL',
        stage: 'demonstrated',
        reason: 'Verified via Proof of Work',
        verification_status: 'evidence_backed',
        updated_at: new Date().toISOString(),
        evidence: [{ id: 'ev-1', evidence_type: 'assessment', title: 'GitHub Viva', reference_url: 'https://github.com', notes: 'Verified', created_at: new Date().toISOString() }],
      },
    ];
    db.proposals = [
      {
        id: 'prop-1',
        agent_name: 'Scout',
        title: isAnanya ? 'Apply to Student Design Challenge (Sample)' : 'Apply to Backend Buildathon (Sample)',
        rationale: 'Matches your current skill stage.',
        status: 'pending',
      },
    ];
    db.applications = [
      {
        id: 'app-1',
        title: isAnanya ? 'Young Designers Workshop (Sample)' : 'Backend Hackathon (Sample)',
        organizer: 'CareerOS Sample Catalog',
        category: 'hackathon',
        deadline: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        status: 'applied',
      },
    ];
    saveDB(db);
    return { loaded: body.persona } as T;
  }

  // Base Camp & Plan My Day
  if (path === '/base-camp') {
    const verified = db.skills.filter((s) => s.stage === 'demonstrated').length;
    const ms = db.roadmap?.milestones ?? [];
    const doneMs = ms.filter((m) => m.status === 'completed').length;
    const dirPts = db.chosenPath ? 15 : db.testDrives.length ? 7.5 : 0;
    const skPts = db.skills.length ? Math.round((verified / db.skills.length) * 25) : 0;
    const rmPts = ms.length ? Math.round((doneMs / ms.length) * 20) : 0;
    const appPts = Math.min(15, Math.round((db.applications.filter((a) => a.status !== 'saved').length / 3) * 15));
    const ivPts = db.interviews.length ? Math.round((Number(db.interviews[0].average_score || 0) / 10) * 15) : 0;
    const resPts = 10;
    return {
      readiness: {
        total: Math.round(dirPts + skPts + rmPts + appPts + ivPts + resPts),
        breakdown: { direction: dirPts, proven_skills: skPts, roadmap: rmPts, applications: appPts, interview: ivPts, resume: resPts },
        caption: 'A progress signal, not a job guarantee.',
      },
      counts: {
        test_drives: db.testDrives.length,
        has_chosen_path: Boolean(db.chosenPath),
        verified_skills: verified,
        done_milestones: doneMs,
        total_milestones: ms.length,
        pending_proposals: db.proposals.filter((p) => p.status === 'pending').length,
      },
      next_milestone: ms.find((m) => m.status !== 'completed') ?? null,
      deadlines: db.applications,
    } as T;
  }
  if (path === '/base-camp/plan-day' && method === 'POST') {
    const m = Number(body.minutes || 30);
    return {
      focus: `${m}-minute focused CareerOS session`,
      tasks: [
        { title: 'Work on your next roadmap milestone', minutes: Math.round(m * 0.5), why: 'Core forward progress.', href: '/roadmap' },
        { title: 'Verify 1 skill in Proof of Work', minutes: Math.round(m * 0.5), why: 'Turns practice into evidence.', href: '/proof' },
      ],
    } as T;
  }

  // Test Drive, Futures, Roadmap, Skills, Gap, Resume, Interview, Proposals, Agent, Opportunities
  if (path === '/test-drive' && method === 'GET') return db.testDrives as T;
  if (path === '/test-drive' && method === 'POST') {
    const item = { id: 'td-' + Date.now(), role: body.role, instinct_score: 88, summary: `Completed ${String(body.role)} roleplay.`, created_at: new Date().toISOString() };
    db.testDrives.unshift(item);
    saveDB(db);
    return item as T;
  }
  if (path === '/futures' && method === 'GET') {
    return {
      catalog: [
        { id: 'swe', title: 'Software Engineer', exams: 'GATE / Placements', cost_inr: '₹0 – ₹15,000', years_to_salary: '0.5 – 4 years', day_at_25: 'Building APIs & shipping code.', required_skills: ['Git', 'SQL', 'Data Structures'] },
        { id: 'data', title: 'Data & AI Engineer', exams: 'Placements / Kaggle', cost_inr: '₹0 – ₹20,000', years_to_salary: '1 – 4 years', day_at_25: 'SQL pipelines & ML evaluation.', required_skills: ['Python', 'SQL', 'Statistics'] },
        { id: 'design', title: 'Product & UI/UX Designer', exams: 'UCEED / Portfolio', cost_inr: '₹0 – ₹25,000', years_to_salary: '1 – 4 years', day_at_25: 'User interviews & Figma flows.', required_skills: ['Design', 'Figma', 'Communication'] },
      ],
      chosen: db.chosenPath,
    } as T;
  }
  if (path === '/futures' && method === 'POST') {
    db.chosenPath = {
      id: 'cp-1',
      path_id: body.path_id,
      title: body.path_id === 'design' ? 'Product & UI/UX Designer' : body.path_id === 'data' ? 'Data & AI Engineer' : 'Software Engineer',
      compared_with: body.compared_with ?? null,
      parent_brief_lang: body.lang ?? 'en',
      parent_brief: `Parent Brief (${String(body.path_id).toUpperCase()}): Structured skill progression with verifiable milestones.`,
    };
    saveDB(db);
    return db.chosenPath as T;
  }
  if (path === '/roadmaps/current') return db.roadmap as T;
  if (path === '/roadmaps/generate' && method === 'POST') {
    db.roadmap = {
      roadmap: { id: 'rm-1', career_goal_title: String(db.chosenPath?.title || 'Software Engineer'), ai_powered: false, created_at: new Date().toISOString() },
      milestones: [
        { id: 'm1', roadmap_id: 'rm-1', horizon: 'short_term', order_index: 0, title: 'Core Foundations', description: 'Learn core syntax and Git.', reason: 'Foundation first.', required_skills: ['Git'], prerequisites: [], expected_outcome: '1 repo pushed.', completion_criteria: ['Repo live'], status: 'in_progress', completion_evidence: null },
        { id: 'm2', roadmap_id: 'rm-1', horizon: 'medium_term', order_index: 1, title: 'Applied Project', description: 'Build a small project.', reason: 'Demonstrates skill.', required_skills: ['SQL'], prerequisites: [], expected_outcome: 'Working app.', completion_criteria: ['README added'], status: 'pending', completion_evidence: null },
        { id: 'm3', roadmap_id: 'rm-1', horizon: 'long_term', order_index: 2, title: 'Portfolio & Interviews', description: 'Prepare for roles.', reason: 'Readiness.', required_skills: ['Problem-Solving'], prerequisites: [], expected_outcome: 'Ready to apply.', completion_criteria: ['Mock interview done'], status: 'pending', completion_evidence: null },
      ],
    };
    saveDB(db);
    return db.roadmap as T;
  }
  if (path === '/skills/passport') {
    return { disclaimer: 'Personal progression passport, not an official certification.', career_goal: db.chosenPath?.title ?? null, missing_for_goal: [], skills: db.skills } as T;
  }
  if (path === '/proposals') return db.proposals as T;
  if (path.startsWith('/proposals/') && method === 'PATCH') {
    const id = path.split('/').pop();
    db.proposals = db.proposals.map((p) => (p.id === id ? { ...p, status: body.status } : p));
    saveDB(db);
    return { id, status: body.status } as T;
  }
  if (path === '/applications') return db.applications as T;
  if (path === '/opportunities') {
    return [
      { id: 'o1', title: 'Beginner Buildathon (Sample Demo)', organizer: 'CareerOS Demo Catalog', description: '48-hour beginner buildathon.', opportunity_type: 'hackathon', eligibility_criteria: 'Open to undergrads', required_skills: ['Git'], education_requirements: 'Any', location_mode: 'Online', deadline: null, official_url: 'https://example.org', verification_status: 'sample_demo', is_saved: false },
    ] as T;
  }
  if (path === '/agent/chat' && method === 'POST') {
    const reply = `Based on your CareerOS profile (${db.student.display_name}), focus on completing your next milestone in Chapter 04 and verifying 1 skill in Proof of Work.`;
    const rec = { recommendation_id: 'rec-' + Date.now(), type: 'learning', title: 'Complete Next Milestone', reason: 'Advances your readiness score.', based_on: ['student_profiles'], prerequisites: [], estimated_hours: 2, expected_outcome: 'Updated roadmap', completion_criteria: ['Submit evidence'], next_action: 'Open Roadmap', status: 'proposed' };
    db.chat.push({ id: 'u-' + Date.now(), role: 'user', content: body.message, recommendation: null, ai_powered: false, created_at: new Date().toISOString() });
    db.chat.push({ id: 'a-' + Date.now(), role: 'assistant', content: reply, recommendation: rec, ai_powered: false, created_at: new Date().toISOString() });
    saveDB(db);
    return { ai_powered: false, reply, recommendation: rec } as T;
  }
  if (path === '/agent/history') return db.chat as T;
  if (path === '/resume-studio' && method === 'GET') return db.identityKit as T;
  if (path === '/resume-studio' && method === 'POST') {
    db.identityKit = body;
    saveDB(db);
    return db.identityKit as T;
  }
  if (path === '/interview-coach' && method === 'GET') return db.interviews as T;
  if (path === '/gap-compiler' && method === 'GET') return db.gapReports as T;
  if (path === '/learning/skill-gap') return { career_goal: db.chosenPath?.title ?? null, known_skills: db.profile.known_skills, required_skills: ['Git', 'SQL'], matched_skills: [], missing_skills: ['Git', 'SQL'], weekly_hours: db.profile.weekly_hours } as T;
  if (path === '/learning/tasks') return db.learningTasks as T;
  if (path === '/projects/recommend') return { ai_powered: false, recommendations: [] } as T;
  if (path === '/projects') return db.projects as T;

  return {} as T;
}
