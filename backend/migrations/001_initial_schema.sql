-- CareerOS Phase 1: Initial Schema, Triggers, RLS, and Transactional RPCs

-- 1. Shared updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Core Tables
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE,
  display_name TEXT NOT NULL DEFAULT 'Student',
  auth_type TEXT NOT NULL DEFAULT 'demo' CHECK (auth_type IN ('demo', 'supabase')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_students_updated_at ON students;
CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON students
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS student_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
  education_level TEXT,
  academic_year TEXT,
  branch TEXT,
  career_interests TEXT[] NOT NULL DEFAULT '{}',
  known_skills TEXT[] NOT NULL DEFAULT '{}',
  skill_level TEXT,
  has_projects BOOLEAN,
  has_hackathon_exp BOOLEAN,
  weekly_hours INTEGER CHECK (weekly_hours >= 0 AND weekly_hours <= 168),
  biggest_difficulty TEXT,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_student_profiles_updated_at ON student_profiles;
CREATE TRIGGER trg_student_profiles_updated_at
  BEFORE UPDATE ON student_profiles
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS student_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_sessions_student_id
  ON student_sessions(student_id);

CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_student_id_created_at
  ON activity_logs(student_id, created_at DESC);

-- 3. Row-Level Security (Default-Deny for client roles in Phase 1)
-- Backend service_role is the sole access path in Phase 1 and enforces ownership in middleware.
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- 4. Transactional RPCs
CREATE OR REPLACE FUNCTION create_demo_student_with_session(
  p_display_name TEXT,
  p_token_hash TEXT,
  p_expires_at TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_student students%ROWTYPE;
  v_profile student_profiles%ROWTYPE;
BEGIN
  INSERT INTO students (display_name, auth_type)
  VALUES (COALESCE(NULLIF(TRIM(p_display_name), ''), 'Student'), 'demo')
  RETURNING * INTO v_student;

  INSERT INTO student_profiles (student_id)
  VALUES (v_student.id)
  RETURNING * INTO v_profile;

  INSERT INTO student_sessions (student_id, token_hash, expires_at)
  VALUES (v_student.id, p_token_hash, p_expires_at);

  INSERT INTO activity_logs (student_id, action, entity_type, entity_id, metadata)
  VALUES (v_student.id, 'student_created', 'student', v_student.id, jsonb_build_object('auth_type', 'demo'));

  RETURN jsonb_build_object(
    'student', to_jsonb(v_student),
    'profile', to_jsonb(v_profile)
  );
END;
$$;

CREATE OR REPLACE FUNCTION update_student_profile_atomic(
  p_student_id UUID,
  p_display_name TEXT,
  p_profile JSONB,
  p_log_metadata JSONB DEFAULT '{}'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_student students%ROWTYPE;
  v_profile student_profiles%ROWTYPE;
BEGIN
  IF p_display_name IS NOT NULL THEN
    UPDATE students
    SET display_name = p_display_name
    WHERE id = p_student_id
    RETURNING * INTO v_student;
  ELSE
    SELECT * INTO v_student FROM students WHERE id = p_student_id;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Student not found';
  END IF;

  UPDATE student_profiles
  SET
    education_level = CASE WHEN p_profile ? 'education_level' THEN p_profile->>'education_level' ELSE education_level END,
    academic_year = CASE WHEN p_profile ? 'academic_year' THEN p_profile->>'academic_year' ELSE academic_year END,
    branch = CASE WHEN p_profile ? 'branch' THEN p_profile->>'branch' ELSE branch END,
    career_interests = CASE WHEN p_profile ? 'career_interests' THEN ARRAY(SELECT jsonb_array_elements_text(p_profile->'career_interests')) ELSE career_interests END,
    known_skills = CASE WHEN p_profile ? 'known_skills' THEN ARRAY(SELECT jsonb_array_elements_text(p_profile->'known_skills')) ELSE known_skills END,
    skill_level = CASE WHEN p_profile ? 'skill_level' THEN p_profile->>'skill_level' ELSE skill_level END,
    has_projects = CASE WHEN p_profile ? 'has_projects' THEN (p_profile->>'has_projects')::BOOLEAN ELSE has_projects END,
    has_hackathon_exp = CASE WHEN p_profile ? 'has_hackathon_exp' THEN (p_profile->>'has_hackathon_exp')::BOOLEAN ELSE has_hackathon_exp END,
    weekly_hours = CASE WHEN p_profile ? 'weekly_hours' THEN (p_profile->>'weekly_hours')::INTEGER ELSE weekly_hours END,
    biggest_difficulty = CASE WHEN p_profile ? 'biggest_difficulty' THEN p_profile->>'biggest_difficulty' ELSE biggest_difficulty END,
    onboarding_completed = CASE WHEN p_profile ? 'onboarding_completed' THEN (p_profile->>'onboarding_completed')::BOOLEAN ELSE onboarding_completed END
  WHERE student_id = p_student_id
  RETURNING * INTO v_profile;

  INSERT INTO activity_logs (student_id, action, entity_type, entity_id, metadata)
  VALUES (p_student_id, 'profile_updated', 'student_profile', v_profile.id, COALESCE(p_log_metadata, '{}'));

  RETURN jsonb_build_object(
    'student', to_jsonb(v_student),
    'profile', to_jsonb(v_profile)
  );
END;
$$;

-- 5. Session cleanup helper
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  DELETE FROM student_sessions
  WHERE expires_at < NOW() - INTERVAL '30 days'
     OR (revoked_at IS NOT NULL AND revoked_at < NOW() - INTERVAL '30 days');
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;
