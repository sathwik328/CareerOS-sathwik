import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import {
  chooseFuture,
  getFutures,
  type CareerCatalogItem,
  type ChosenPath,
} from '../api/chapters';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';

export function ParallelFuturesPage() {
  const [catalog, setCatalog] = useState<CareerCatalogItem[]>([]);
  const [chosen, setChosen] = useState<ChosenPath | null>(null);
  const [leftId, setLeftId] = useState('swe');
  const [rightId, setRightId] = useState('data');
  const [lang, setLang] = useState<'en' | 'hi' | 'te'>('en');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getFutures()
      .then((res) => {
        setCatalog(res.catalog);
        setChosen(res.chosen);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load futures.'))
      .finally(() => setLoading(false));
  }, []);

  const handleChoose = async (pathId: string, otherId: string) => {
    setError(null);
    try {
      const res = await chooseFuture(pathId, otherId, lang);
      setChosen(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to confirm path.');
    }
  };

  if (loading) return <LoadingState label="Loading Parallel Futures..." />;

  const left = catalog.find((c) => c.id === leftId);
  const right = catalog.find((c) => c.id === rightId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)]">
          Chapter 03: Parallel Futures
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Compare two paths side by side (exams, cost, time to first salary) and generate a
          Parent Brief.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { item: left, setter: setLeftId, otherId: rightId, val: leftId },
          { item: right, setter: setRightId, otherId: leftId, val: rightId },
        ].map((col, idx) => (
          <Card key={idx} className="space-y-4">
            <select
              aria-label={`Select path ${idx + 1}`}
              value={col.val}
              onChange={(e) => col.setter(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            >
              {catalog.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            {col.item && (
              <div className="space-y-2.5 text-sm">
                <p>
                  <strong className="text-[var(--text-muted)]">Exams / Prep:</strong>{' '}
                  {col.item.exams}
                </p>
                <p>
                  <strong className="text-[var(--text-muted)]">Estimated Cost:</strong>{' '}
                  {col.item.cost_inr}
                </p>
                <p>
                  <strong className="text-[var(--text-muted)]">Years to First Salary:</strong>{' '}
                  {col.item.years_to_salary}
                </p>
                <p>
                  <strong className="text-[var(--text-muted)]">A Day at 25:</strong>{' '}
                  {col.item.day_at_25}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {col.item.required_skills.map((s) => (
                    <Badge key={s}>{s}</Badge>
                  ))}
                </div>
                <Button
                  size="sm"
                  className="mt-2"
                  variant={chosen?.path_id === col.item.id ? 'secondary' : 'primary'}
                  onClick={() => void handleChoose(col.item!.id, col.otherId)}
                >
                  {chosen?.path_id === col.item.id ? 'Chosen Future ✓' : 'Choose This Future'}
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>

      {chosen && (
        <Card className="space-y-3 print:border-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge variant="teal">Parent Brief</Badge>
              <h2 className="text-base font-semibold text-[var(--text)] mt-1">
                For Parents — Chosen Path: {chosen.title}
              </h2>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              {(['en', 'hi', 'te'] as const).map((l) => (
                <Button
                  key={l}
                  size="sm"
                  variant={lang === l ? 'primary' : 'secondary'}
                  onClick={() => {
                    setLang(l);
                    void handleChoose(chosen.path_id, chosen.compared_with ?? rightId);
                  }}
                >
                  {l === 'en' ? 'English' : l === 'hi' ? 'हिन्दी' : 'తెలుగు'}
                </Button>
              ))}
              <Button size="sm" variant="ghost" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                <span>Print</span>
              </Button>
            </div>
          </div>
          <p className="text-sm text-[var(--text)] leading-relaxed bg-[var(--surface-2)] p-4 rounded-lg">
            {chosen.parent_brief}
          </p>
        </Card>
      )}
    </div>
  );
}
