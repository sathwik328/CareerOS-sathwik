-- CareerOS Migration 007: Chapters 02-09, Base Camp, Applications & Proposals

CREATE TABLE IF NOT EXISTS test_drive_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  instinct_score INTEGER NOT NULL CHECK (instinct_score >= 0 AND instinct_score <= 100),
  summary TEXT NOT NULL,
  answers JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_test_drive_student ON test_drive_results(student_id);

CREATE TABLE IF NOT EXISTS chosen_paths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
  path_id TEXT NOT NULL,
  title TEXT NOT NULL,
  compared_with TEXT,
  parent_brief_lang TEXT NOT NULL DEFAULT 'en',
  parent_brief TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
DROP TRIGGER IF EXISTS trg_chosen_paths_updated_at ON chosen_paths;
CREATE TRIGGER trg_chosen_paths_updated_at BEFORE UPDATE ON chosen_paths FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS gap_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  target_role TEXT NOT NULL,
  hireability_score INTEGER NOT NULL CHECK (hireability_score >= 0 AND hireability_score <= 100),
  gaps TEXT[] NOT NULL DEFAULT '{}',
  sprint_weeks JSONB NOT NULL DEFAULT '[]',
  resume_bullets TEXT[] NOT NULL DEFAULT '{}',
  pushed_to_roadmap BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_gap_reports_student ON gap_reports(student_id);

CREATE TABLE IF NOT EXISTS identity_kits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
  headline TEXT NOT NULL,
  about TEXT NOT NULL,
  pitch_30s TEXT NOT NULL,
  resume_markdown TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
DROP TRIGGER IF EXISTS trg_identity_kits_updated_at ON identity_kits;
CREATE TRIGGER trg_identity_kits_updated_at BEFORE UPDATE ON identity_kits FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS interview_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  level TEXT NOT NULL,
  questions JSONB NOT NULL DEFAULT '[]',
  average_score INTEGER NOT NULL CHECK (average_score >= 0 AND average_score <= 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_student ON interview_sessions(student_id);

CREATE TABLE IF NOT EXISTS proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL CHECK (agent_name IN ('Explorer', 'Planner', 'Scout', 'Verifier', 'Advocate')),
  title TEXT NOT NULL,
  rationale TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_proposals_student ON proposals(student_id);
DROP TRIGGER IF EXISTS trg_proposals_updated_at ON proposals;
CREATE TRIGGER trg_proposals_updated_at BEFORE UPDATE ON proposals FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  organizer TEXT NOT NULL,
  category TEXT NOT NULL,
  deadline DATE,
  url TEXT,
  status TEXT NOT NULL DEFAULT 'saved' CHECK (status IN ('saved', 'applied', 'interviewing', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_applications_student ON applications(student_id);
DROP TRIGGER IF EXISTS trg_applications_updated_at ON applications;
CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON applications FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Default-deny RLS on all new tables
ALTER TABLE test_drive_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE chosen_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE gap_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_kits ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
