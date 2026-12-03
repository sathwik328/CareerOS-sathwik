import { useEffect, useState } from 'react';
import { getIdentityKit, saveIdentityKit, type IdentityKit } from '../api/chapters';
import { getSkillPassport, type SkillPassport } from '../api/skillproof';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';

export function ProfessionalIdentityPage() {
  const [kit, setKit] = useState<IdentityKit>({
    headline: '',
    about: '',
    pitch_30s: '',
    resume_markdown: '',
  });
  const [passport, setPassport] = useState<SkillPassport | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      getIdentityKit().catch(() => null),
      getSkillPassport().catch(() => null),
    ])
      .then(([k, sp]) => {
        if (k) setKit(k);
        setPassport(sp);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load Resume Studio.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const saved = await saveIdentityKit(kit);
      setKit(saved);
      setSavedMsg('Identity kit saved to Supabase.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save identity kit.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading Resume Studio..." />;

  const verifiedSkills =
    passport?.skills.filter((s) => s.stage === 'demonstrated') ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)]">
          Chapter 07: Resume Studio
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Build your LinkedIn headline, About, 30-second pitch, and truthful resume using
          real verified work.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {savedMsg && (
        <div className="rounded-lg border border-[var(--success)]/40 bg-[var(--success)]/10 p-3 text-sm text-[var(--success)]">
          {savedMsg}
        </div>
      )}

      <Card className="space-y-2">
        <h2 className="text-sm font-semibold text-[var(--text)]">
          Verified Skills (marked ✓ in your resume)
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {verifiedSkills.length > 0 ? (
            verifiedSkills.map((s) => (
              <Badge key={s.id} variant="teal">
                {s.skill_name} ✓
              </Badge>
            ))
          ) : (
            <span className="text-xs text-[var(--text-muted)]">
              No verified skills yet. Verify skills in Chapter 05 (Proof of Work).
            </span>
          )}
        </div>
      </Card>

      <Card>
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="LinkedIn Headline"
            value={kit.headline}
            onChange={(e) => setKit({ ...kit, headline: e.target.value })}
            required
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--text)]">
              LinkedIn About
            </label>
            <textarea
              rows={3}
              value={kit.about}
              onChange={(e) => setKit({ ...kit, about: e.target.value })}
              required
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 text-sm text-[var(--text)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--text)]">
              30-Second Elevator Pitch
            </label>
            <textarea
              rows={2}
              value={kit.pitch_30s}
              onChange={(e) => setKit({ ...kit, pitch_30s: e.target.value })}
              required
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 text-sm text-[var(--text)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--text)]">
              Truthful Resume (Markdown)
            </label>
            <textarea
              rows={6}
              value={kit.resume_markdown}
              onChange={(e) => setKit({ ...kit, resume_markdown: e.target.value })}
              required
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 font-mono text-xs text-[var(--text)]"
            />
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Identity Kit'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
