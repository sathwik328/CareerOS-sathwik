-- CareerOS Migration 008: Application status values (saved, applied, interview, offer, rejected)
ALTER TABLE applications DROP CONSTRAINT IF EXISTS applications_status_check;
ALTER TABLE applications
  ADD CONSTRAINT applications_status_check
  CHECK (status IN ('saved', 'applied', 'interview', 'offer', 'rejected'));
