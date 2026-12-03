import { useEffect, useState } from 'react';
import { getTestDrives, submitTestDrive, type TestDriveResult } from '../api/chapters';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';

const SCENARIOS: Record<
  string,
  Array<{ q: string; options: Array<{ label: string; score: number }> }>
> = {
  'Software Engineer': [
    {
      q: 'Your API endpoint suddenly takes 4 seconds instead of 100ms in production. First move?',
      options: [
        { label: 'Check database query latency & recent deploy logs', score: 95 },
        { label: 'Restart the server and hope it resolves', score: 45 },
      ],
    },
    {
      q: 'A teammate submits a PR that works but has zero tests or error handling.',
      options: [
        { label: 'Request unit tests and edge-case checks politely', score: 90 },
        { label: 'Approve immediately to ship faster', score: 50 },
      ],
    },
  ],
  'Data & AI Engineer': [
    {
      q: 'Your model achieves 99% accuracy on training data but 62% on real users.',
      options: [
        { label: 'Investigate data leakage and overfitting on validation split', score: 95 },
        { label: 'Deploy it anyway and retrain next month', score: 40 },
      ],
    },
    {
      q: '20% of a key dataset column is missing.',
      options: [
        { label: 'Analyze why values are missing before imputing or dropping', score: 90 },
        { label: 'Replace all missing values with 0 silently', score: 45 },
      ],
    },
  ],
  'Product & UI/UX Designer': [
    {
      q: 'Users drop off on step 2 of your signup form.',
      options: [
        { label: 'Watch 5 user sessions and remove unnecessary fields', score: 95 },
        { label: 'Change the button color to make it brighter', score: 50 },
      ],
    },
    {
      q: 'Engineering says a custom animation will delay launch by 2 weeks.',
      options: [
        { label: 'Ship a clean accessible transition now, iterate later', score: 90 },
        { label: 'Block the launch until the animation is built', score: 55 },
      ],
    },
  ],
};

export function TestDrivePage() {
  const [role, setRole] = useState('Software Engineer');
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [history, setHistory] = useState<TestDriveResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getTestDrives()
      .then(setHistory)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load results.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async () => {
    const qs = SCENARIOS[role];
    const answers = qs.map((item, idx) => {
      const opt = item.options[picks[idx] ?? 0];
      return { scenario: item.q, choice: opt.label, score: opt.score };
    });
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitTestDrive(role, answers);
      setHistory((prev) => [res, ...prev]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to submit Test Drive.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading Test Drive..." />;

  const questions = SCENARIOS[role];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)]">
          Chapter 02: Career Test Drive
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Experience a 3-minute day-in-the-life roleplay and measure your decision instinct.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <div className="flex flex-wrap gap-2">
        {Object.keys(SCENARIOS).map((r) => (
          <Button
            key={r}
            size="sm"
            variant={role === r ? 'primary' : 'secondary'}
            onClick={() => {
              setRole(r);
              setPicks({});
            }}
          >
            {r}
          </Button>
        ))}
      </div>

      <Card className="space-y-5">
        <h2 className="text-base font-semibold text-[var(--text)]">
          Roleplay: {role}
        </h2>
        {questions.map((item, idx) => (
          <div key={item.q} className="space-y-2">
            <p className="text-sm font-medium text-[var(--text)]">
              {idx + 1}. {item.q}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {item.options.map((opt, oIdx) => {
                const selected = (picks[idx] ?? 0) === oIdx;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setPicks((p) => ({ ...p, [idx]: oIdx }))}
                    className={`p-3 rounded-lg border text-left text-xs sm:text-sm cursor-pointer ${
                      selected
                        ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--text)] font-medium'
                        : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <Button onClick={() => void handleSubmit()} disabled={submitting}>
          {submitting ? 'Scoring...' : 'Complete Test Drive'}
        </Button>
      </Card>

      {history.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text)]">Past Test Drives</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {history.map((h) => (
              <Card key={h.id} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[var(--text)]">{h.role}</span>
                  <Badge variant="teal">Instinct: {h.instinct_score}/100</Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">{h.summary}</p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
