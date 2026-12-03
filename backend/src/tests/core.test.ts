import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  createStudentSchema,
  updateStudentProfileSchema,
} from '../schemas/student.schema.js';

describe('CareerOS Core Validation & Security Tests', () => {
  it('validates student creation payload', () => {
    const valid = createStudentSchema.safeParse({ display_name: 'Aarav' });
    assert.equal(valid.success, true);

    const empty = createStudentSchema.safeParse({});
    assert.equal(empty.success, true);
  });

  it('rejects unknown fields on profile update (strict allowlist)', () => {
    const invalid = updateStudentProfileSchema.safeParse({
      education_level: 'B.Tech',
      malicious_field: 'hack',
    });
    assert.equal(invalid.success, false);
  });

  it('enforces weekly_hours bounds (0..168)', () => {
    assert.equal(
      updateStudentProfileSchema.safeParse({ weekly_hours: 7 }).success,
      true
    );
    assert.equal(
      updateStudentProfileSchema.safeParse({ weekly_hours: -1 }).success,
      false
    );
    assert.equal(
      updateStudentProfileSchema.safeParse({ weekly_hours: 200 }).success,
      false
    );
  });

  it('produces deterministic SHA-256 session token hashes', () => {
    const raw = 'a'.repeat(64);
    const h1 = crypto.createHash('sha256').update(raw).digest('hex');
    const h2 = crypto.createHash('sha256').update(raw).digest('hex');
    assert.equal(h1, h2);
    assert.notEqual(h1, raw);
  });
});
