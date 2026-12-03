import { useEffect, useState } from 'react';
import {
  compileGap,
  getGapReports,
  pushGapSprint,
  type GapReport,
} from '../api/chapters';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';

export function GapCompilerPage() {
  const [targetRole, setTargetRole] = useState('');
  const [jd, setJd] = useState('');
  const [reports, setReports] = useState<GapReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [compiling, setCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    getGapReports()
      .then(setReports)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load reports.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCompile = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompiling(true);
    setError(null);
    try {
      await compileGap(targetRole, jd);
      setTargetRole('');
      setJd('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compile gap report.');
    } finally {
      setCompiling(false);
    }
  };

  const handlePush = async (id: string) => {
    try {
      await pushGapSprint(id);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to push sprint.');
    }
  };

  if (loading) return <LoadingState label="Loading Gap Compiler..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)]">
          Chapter 06: Gap Compiler
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Paste any job description to get your Hireability Score, missing gaps, and a
          4-week sprint.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <Card>
        <form onSubmit={handleCompile} className="space-y-4">
          <Input
            label="Target Role"
            placeholder="e.g. Backend Engineering Intern"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            required
          />
          <div className="space-y-1.5">
            <label htmlFor="jd-text" className="block text-sm font-medium text-[var(--text)]">
              Paste Job Description
            </label>
            <textarea
              id="jd-text"
              rows={4}
              placeholder="Paste requirements (e.g. Java, SQL, REST APIs, Git, Docker)..."
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              required
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--text)]"
            />
          </div>
          <Button type="submit" disabled={compiling}>
            {compiling ? 'Compiling...' : 'Compile Gap Report'}
          </Button>
        </form>
      </Card>

      {reports.map((r) => (
        <Card key={r.id} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--text)]">{r.target_role}</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Missing skills: {r.gaps.join(', ') || 'None'}
              </p>
            </div>
            <Badge variant={r.hireability_score >= 70 ? 'teal' : 'amber'}>
              Hireability: {r.hireability_score}/100
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {r.sprint_weeks.map((w) => (
              <div
                key={w.week}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3"
              >
                <span className="font-semibold text-[var(--accent)]">Week {w.week}:</span>{' '}
                <span className="text-[var(--text)]">{w.focus}</span>
              </div>
            ))}
          </div>

          <Button
            size="sm"
            variant={r.pushed_to_roadmap ? 'secondary' : 'primary'}
            disabled={r.pushed_to_roadmap}
            onClick={() => void handlePush(r.id)}
          >
            {r.pushed_to_roadmap ? 'Sprint Pushed to Roadmap ✓' : 'Push 4-Week Sprint to Roadmap'}
          </Button>
        </Card>
      ))}
    </div>
  );
}
