-- CareerOS Phase 5: AI Career Agent, Weekly Planner, Adaptive Recovery Planner & Opportunities

CREATE TABLE IF NOT EXISTS opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  organizer TEXT NOT NULL,
  description TEXT NOT NULL,
  opportunity_type TEXT NOT NULL CHECK (opportunity_type IN ('hackathon', 'competition', 'workshop', 'program', 'community', 'scholarship')),
  eligibility_criteria TEXT NOT NULL,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  education_requirements TEXT,
  location_mode TEXT NOT NULL DEFAULT 'Online',
  deadline TIMESTAMPTZ,
  official_url TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'sample_demo' CHECK (verification_status IN ('verified', 'sample_demo', 'unverified')),
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'saved' CHECK (status IN ('saved', 'applied')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, opportunity_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_opportunities_student_id ON saved_opportunities(student_id);

CREATE TABLE IF NOT EXISTS weekly_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  total_available_hours NUMERIC(4,1) NOT NULL CHECK (total_available_hours >= 0),
  total_planned_hours NUMERIC(4,1) NOT NULL CHECK (total_planned_hours >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'superseded', 'completed')),
  ai_powered BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_weekly_plans_student_id ON weekly_plans(student_id);

DROP TRIGGER IF EXISTS trg_weekly_plans_updated_at ON weekly_plans;
CREATE TRIGGER trg_weekly_plans_updated_at
  BEFORE UPDATE ON weekly_plans
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS weekly_plan_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES weekly_plans(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('learning', 'building', 'exploration', 'review')),
  title TEXT NOT NULL,
  estimated_hours NUMERIC(4,1) NOT NULL CHECK (estimated_hours > 0),
  completion_criteria TEXT[] NOT NULL DEFAULT '{}',
  reason TEXT NOT NULL,
  expected_outcome TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_weekly_plan_tasks_plan_id ON weekly_plan_tasks(plan_id);
CREATE INDEX IF NOT EXISTS idx_weekly_plan_tasks_student_id ON weekly_plan_tasks(student_id);

DROP TRIGGER IF EXISTS trg_weekly_plan_tasks_updated_at ON weekly_plan_tasks;
CREATE TRIGGER trg_weekly_plan_tasks_updated_at
  BEFORE UPDATE ON weekly_plan_tasks
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS recovery_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  original_plan_id UUID REFERENCES weekly_plans(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  updated_available_hours NUMERIC(4,1) NOT NULL CHECK (updated_available_hours >= 0),
  proposed_changes JSONB NOT NULL DEFAULT '[]',
  explanation TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recovery_plans_student_id ON recovery_plans(student_id);

DROP TRIGGER IF EXISTS trg_recovery_plans_updated_at ON recovery_plans;
CREATE TRIGGER trg_recovery_plans_updated_at
  BEFORE UPDATE ON recovery_plans
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS agent_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Career Agent Session',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_conversations_student_id ON agent_conversations(student_id);

DROP TRIGGER IF EXISTS trg_agent_conversations_updated_at ON agent_conversations;
CREATE TRIGGER trg_agent_conversations_updated_at
  BEFORE UPDATE ON agent_conversations
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS agent_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES agent_conversations(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  recommendation JSONB,
  ai_powered BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_messages_conversation_id ON agent_messages(conversation_id, created_at ASC);

CREATE TABLE IF NOT EXISTS agent_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  recommendation_id TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  reason TEXT NOT NULL,
  based_on TEXT[] NOT NULL DEFAULT '{}',
  prerequisites TEXT[] NOT NULL DEFAULT '{}',
  estimated_hours NUMERIC(4,1) NOT NULL DEFAULT 1,
  expected_outcome TEXT NOT NULL,
  completion_criteria TEXT[] NOT NULL DEFAULT '{}',
  next_action TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_recommendations_student_id ON agent_recommendations(student_id);

DROP TRIGGER IF EXISTS trg_agent_recommendations_updated_at ON agent_recommendations;
CREATE TRIGGER trg_agent_recommendations_updated_at
  BEFORE UPDATE ON agent_recommendations
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- Default-deny RLS for client roles
ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_plan_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE recovery_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_recommendations ENABLE ROW LEVEL SECURITY;

-- Seed clearly-labeled sample/demo opportunities (never presented as live verified events)
INSERT INTO opportunities (
  title, organizer, description, opportunity_type, eligibility_criteria,
  required_skills, education_requirements, location_mode, deadline, official_url, verification_status
) VALUES
(
  'Beginner Buildathon (Sample Demo)',
  'CareerOS Demo Catalog',
  'A 48-hour beginner-friendly buildathon focused on shipping a small working prototype with clean documentation.',
  'hackathon',
  'Open to 1st and 2nd year undergraduate students',
  ARRAY['Git & GitHub', 'Programming Basics'],
  'Undergraduate / B.Tech',
  'Online',
  NULL,
  'https://example.org/beginner-buildathon',
  'sample_demo'
),
(
  'Data Exploration Challenge (Sample Demo)',
  'CareerOS Demo Catalog',
  'Analyze a public dataset and present 3 actionable insights using Python or SQL.',
  'competition',
  'Students with basic Python or SQL familiarity',
  ARRAY['Python', 'SQL'],
  'Undergraduate',
  'Online',
  NULL,
  'https://example.org/data-challenge',
  'sample_demo'
),
(
  'Open Source First-PR Workshop (Sample Demo)',
  'CareerOS Demo Catalog',
  'Hands-on workshop covering Git branching, pull requests, and issue triage.',
  'workshop',
  'Open to all beginners',
  ARRAY['Git & GitHub'],
  'Any',
  'Online',
  NULL,
  'https://example.org/open-source-workshop',
  'sample_demo'
);
