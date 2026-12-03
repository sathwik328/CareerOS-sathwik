-- CareerOS Phase 2: Onboarding, Career Discovery, Goals & Career Experiment Lab

CREATE TABLE IF NOT EXISTS career_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'exploring' CHECK (status IN ('suggested', 'exploring', 'confirmed')),
  source TEXT NOT NULL DEFAULT 'system' CHECK (source IN ('ai', 'system', 'student')),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_career_goals_student_id ON career_goals(student_id);

DROP TRIGGER IF EXISTS trg_career_goals_updated_at ON career_goals;
CREATE TRIGGER trg_career_goals_updated_at
  BEFORE UPDATE ON career_goals
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS career_experiments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  career_field TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  prerequisites TEXT[] NOT NULL DEFAULT '{}',
  estimated_minutes INTEGER NOT NULL CHECK (estimated_minutes > 0),
  instructions TEXT NOT NULL,
  practical_activity TEXT NOT NULL,
  completion_criteria TEXT[] NOT NULL DEFAULT '{}',
  reflection_questions TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_experiments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  experiment_id UUID NOT NULL REFERENCES career_experiments(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  reflection_answers JSONB NOT NULL DEFAULT '{}',
  interest_rating INTEGER CHECK (interest_rating >= 1 AND interest_rating <= 5),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, experiment_id)
);

CREATE INDEX IF NOT EXISTS idx_student_experiments_student_id
  ON student_experiments(student_id);

DROP TRIGGER IF EXISTS trg_student_experiments_updated_at ON student_experiments;
CREATE TRIGGER trg_student_experiments_updated_at
  BEFORE UPDATE ON student_experiments
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- Default-deny RLS for client roles
ALTER TABLE career_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE career_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_experiments ENABLE ROW LEVEL SECURITY;

-- Seed initial grounded Career Experiment Lab activities
INSERT INTO career_experiments (
  slug, career_field, title, description, prerequisites, estimated_minutes,
  instructions, practical_activity, completion_criteria, reflection_questions
) VALUES
(
  'swe-simple-calculator',
  'Software Development',
  'Build a Simple CLI or Web Calculator',
  'Experience core software development logic: input handling, functions, edge cases (division by zero), and testing.',
  ARRAY['Basic programming syntax (any language)'],
  45,
  'Write a program that accepts two numbers and an operator (+, -, *, /) and prints the result.',
  'Implement add, subtract, multiply, and divide functions, handle division by zero gracefully, and test with 5 sample inputs.',
  ARRAY['Supports all 4 arithmetic operations', 'Handles division by zero without crashing', 'Tested with at least 5 inputs'],
  ARRAY['Did you enjoy debugging edge cases?', 'What was the hardest part of structuring the code?']
),
(
  'ds-small-dataset-exploration',
  'Data Science & AI',
  'Explore and Interpret a Small Dataset',
  'Practice the core workflow of a data scientist: inspecting raw data, finding patterns, and summarizing insights.',
  ARRAY['Basic spreadsheet or Python/SQL familiarity'],
  45,
  'Take a small CSV dataset (e.g., student study hours vs. exam scores) and compute summary statistics.',
  'Calculate mean, median, min, max, identify any outliers, and write 3 plain-English insights from the numbers.',
  ARRAY['Computed summary statistics', 'Identified at least 1 pattern or outlier', 'Wrote 3 clear insights'],
  ARRAY['Did you enjoy looking for patterns in numbers?', 'Which part felt tedious or confusing?']
),
(
  'sec-networking-basics',
  'Cybersecurity',
  'Beginner Networking & Security Concepts Exercise',
  'Understand how data travels over the internet and how common vulnerabilities arise.',
  ARRAY['None — beginner friendly'],
  40,
  'Trace how a browser loads an HTTPS website (DNS, TCP, TLS, HTTP) and inspect a sample URL for security indicators.',
  'Document the 4 steps of an HTTPS request in your own words and list 3 ways attackers exploit weak authentication.',
  ARRAY['Explained DNS, TCP, TLS, and HTTP roles', 'Listed 3 authentication risks'],
  ARRAY['Did investigating how systems break interest you?', 'Would you like to explore hands-on security labs next?']
)
ON CONFLICT (slug) DO NOTHING;
