-- CareerOS: Email/Password Authentication Support
ALTER TABLE students
  ADD COLUMN IF NOT EXISTS password_hash TEXT;
