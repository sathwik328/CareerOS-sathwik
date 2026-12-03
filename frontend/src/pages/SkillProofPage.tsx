import { useEffect, useState, useCallback } from 'react';
import {
  getSkillPassport,
  submitSkillEvidence,
  type SkillPassport,
  type SkillStage,
} from '../api/skillproof';
import { verifyGithubViva } from '../api/chapters';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { EmptyState } from '../components/ui/EmptyState';

export function SkillProofPage() {
  const [passport, setPassport] = useState<SkillPassport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [skillName, setSkillName] = useState('');
  const [title, setTitle] = useState('');
  const [targetStage, setTargetStage] = useState<SkillStage>('practiced');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [ghUser, setGhUser] = useState('');
  const [ghSkill, setGhSkill] = useState('');
  const [vivaAns, setVivaAns] = useState('');
  const [vivaMsg, setVivaMsg] = useState<string | null>(null);

  const loadPassport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSkillPassport();
      setPassport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load SkillProof passport.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPassport();
  }, [loadPassport]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await submitSkillEvidence({
        skill_name: skillName,
        evidence_type: targetStage === 'demonstrated' ? 'completed_project' : 'practical_exercise',
        title,
        reference_url: referenceUrl.trim() || undefined,
        notes: notes.trim() || undefined,
        target_stage: targetStage,
      });
      setSkillName('');
      setTitle('');
      setReferenceUrl('');
      setNotes('');
      await loadPassport();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit evidence.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading SkillProof Passport..." />;

  const handleViva = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setVivaMsg(null);
    try {
      const res = await verifyGithubViva(ghUser.trim(), ghSkill.trim(), vivaAns.trim());
      setVivaMsg(`Verified (${res.score}/100): ${res.repoSummary}`);
      setGhSkill('');
      setVivaAns('');
      await loadPassport();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub Viva failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">SkillProof Passport</h1>
        <p className="text-sm text-[#4B5563] mt-1">
          Evidence-based skill progression: Interested → Learning → Practiced → Demonstrated.
        </p>
        {passport && (
          <p className="text-xs text-[#6B7280] mt-1">{passport.disclaimer}</p>
        )}
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {vivaMsg && (
        <div className="rounded-lg border border-[var(--success)]/40 bg-[var(--success)]/10 p-3 text-sm text-[var(--success)]">
          {vivaMsg}
        </div>
      )}

      <Card>
        <h2 className="text-base font-semibold text-[var(--text)] mb-2">
          GitHub Proof of Work + Viva Verification
        </h2>
        <p className="text-xs text-[var(--text-muted)] mb-3">
          Enter your public GitHub username and answer a short viva question to verify a skill.
        </p>
        <form onSubmit={handleViva} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="GitHub Username"
              placeholder="e.g. sathwik328"
              value={ghUser}
              onChange={(e) => setGhUser(e.target.value)}
              required
            />
            <Input
              label="Skill Demonstrated"
              placeholder="e.g. TypeScript, SQL"
              value={ghSkill}
              onChange={(e) => setGhSkill(e.target.value)}
              required
            />
          </div>
          <Input
            label="Viva Question: Explain one architecture or bug-fix decision in your repo"
            placeholder="Describe how you structured it or solved a bug..."
            value={vivaAns}
            onChange={(e) => setVivaAns(e.target.value)}
            required
          />
          <Button type="submit" size="sm">
            Verify via GitHub & Viva
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="text-base font-semibold text-[#111827] mb-3">
          Submit Skill Evidence
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Skill Name"
              placeholder="e.g. Git, Python, SQL"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              required
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#111827]">
                Target Stage
              </label>
              <select
                value={targetStage}
                onChange={(e) => setTargetStage(e.target.value as SkillStage)}
                className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
              >
                <option value="interested">Interested</option>
                <option value="learning">Learning</option>
                <option value="practiced">Practiced</option>
                <option value="demonstrated">Demonstrated</option>
              </select>
            </div>
          </div>
          <Input
            label="Activity / Evidence Title"
            placeholder="e.g. Built Expense Tracker CLI"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Reference URL (Required for Demonstrated if no detailed notes)"
              type="url"
              placeholder="https://github.com/..."
              value={referenceUrl}
              onChange={(e) => setReferenceUrl(e.target.value)}
            />
            <Input
              label="Notes"
              placeholder="What did you build or practice?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Record Skill Evidence'}
          </Button>
        </form>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#111827]">Recorded Skills</h2>
        {!passport || passport.skills.length === 0 ? (
          <Card>
            <EmptyState
              title="No skill evidence recorded yet"
              description="Submit practical exercises or project evidence above to build your SkillProof Passport."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {passport.skills.map((s) => (
              <Card key={s.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-[#111827]">{s.skill_name}</h3>
                  <Badge variant={s.stage === 'demonstrated' ? 'teal' : 'amber'}>
                    {s.stage.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-xs text-[#4B5563]">{s.reason}</p>
                <p className="text-xs text-[#6B7280]">
                  Verification: {s.verification_status.replace('_', ' ')} · Evidence items:{' '}
                  {s.evidence.length}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
