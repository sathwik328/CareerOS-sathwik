import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getBaseCamp,
  loadDemoPersona,
  planMyDay,
  type BaseCampSummary,
} from '../api/chapters';
import { CHAPTERS } from '../config/chapters';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';

export function BaseCampPage() {
  const { student, refreshProfile, logout } = useAuth();
  const [summary, setSummary] = useState<BaseCampSummary | null>(null);
  const [dayPlan, setDayPlan] = useState<{
    focus: string;
    tasks: Array<{ title: string; minutes: number; why: string; href: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    getBaseCamp()
      .then(setSummary)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load Base Camp.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handlePlanDay = async (mins: 15 | 30 | 60 | 120) => {
    setPlanning(true);
    try {
      const res = await planMyDay(mins);
      setDayPlan(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to plan day.');
    } finally {
      setPlanning(false);
    }
  };

  const handleDemo = async (persona: 'ananya' | 'rohit') => {
    try {
      await loadDemoPersona(persona);
      await refreshProfile();
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load demo persona.');
    }
  };

  if (loading) return <LoadingState label="Loading Base Camp..." />;

  const isSample = student?.display_name?.includes('Sample Persona');

  return (
    <div className="space-y-6">
      {isSample && (
        <div className="rounded-xl border border-[var(--warm)]/40 bg-[var(--warm)]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>
            You&apos;re exploring a sample student: <strong>{student?.display_name}</strong>
          </span>
          <Button size="sm" variant="secondary" onClick={() => void logout()}>
            Back to my profile
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">
            Base Camp — {student?.display_name ?? 'Student'}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Your command center across all 9 CareerOS chapters.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => void handleDemo('ananya')}>
            Load Demo: Ananya (Class 10)
          </Button>
          <Button size="sm" variant="secondary" onClick={() => void handleDemo('rohit')}>
            Load Demo: Rohit (3rd Yr IT)
          </Button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Readiness Score + Plan My Day */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text)]">
              Career Readiness Score
            </h2>
            <span className="text-2xl font-bold text-[var(--accent)]">
              {summary?.readiness.total ?? 0}/100
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
            <div
              className="h-full bg-[var(--accent)]"
              style={{ width: `${summary?.readiness.total ?? 0}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs text-[var(--text-muted)] pt-1">
            <span>Direction: {summary?.readiness.breakdown.direction ?? 0}/15</span>
            <span>Proven Skills: {summary?.readiness.breakdown.proven_skills ?? 0}/25</span>
            <span>Roadmap: {summary?.readiness.breakdown.roadmap ?? 0}/20</span>
            <span>Applications: {summary?.readiness.breakdown.applications ?? 0}/15</span>
            <span>Interview: {summary?.readiness.breakdown.interview ?? 0}/15</span>
            <span>Resume: {summary?.readiness.breakdown.resume ?? 0}/10</span>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] italic">
            {summary?.readiness.caption}
          </p>
        </Card>

        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--primary)]" />
              <h2 className="text-base font-semibold text-[var(--text)]">Plan My Day</h2>
            </div>
            <div className="flex gap-1.5">
              {([15, 30, 60, 120] as const).map((m) => (
                <Button
                  key={m}
                  size="sm"
                  variant="secondary"
                  disabled={planning}
                  onClick={() => void handlePlanDay(m)}
                >
                  {m}m
                </Button>
              ))}
            </div>
          </div>

          {dayPlan ? (
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--accent)]">{dayPlan.focus}</p>
              {dayPlan.tasks.map((t, i) => (
                <Link
                  key={i}
                  to={t.href}
                  className="block rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 hover:border-[var(--primary)]"
                >
                  <div className="flex items-center justify-between text-sm font-medium text-[var(--text)]">
                    <span>{t.title}</span>
                    <Badge variant="teal">{t.minutes} min</Badge>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{t.why}</p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              Pick how much time you have today (15, 30, 60, or 120 minutes) for a focused
              action plan.
            </p>
          )}
        </Card>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="space-y-1">
          <span className="text-xs text-[var(--text-muted)]">Next Milestone</span>
          <p className="text-sm font-semibold text-[var(--text)]">
            {summary?.next_milestone?.title ?? 'Generate a roadmap in Chapter 04'}
          </p>
        </Card>
        <Card className="space-y-1">
          <span className="text-xs text-[var(--text-muted)]">Verified Skills</span>
          <p className="text-sm font-semibold text-[var(--text)]">
            {summary?.counts.verified_skills ?? 0} verified via Proof of Work
          </p>
        </Card>
        <Card className="space-y-1">
          <span className="text-xs text-[var(--text-muted)]">Pending Approvals</span>
          <p className="text-sm font-semibold text-[var(--text)]">
            {summary?.counts.pending_proposals ?? 0} agent proposal(s)
          </p>
        </Card>
      </div>

      {/* 9-Chapter Area Cards */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-base font-semibold text-[var(--text)]">All 9 Chapters</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHAPTERS.map((ch) => (
            <Link key={ch.href} to={ch.href} className="group">
              <Card className="h-full hover:border-[var(--primary)] transition-colors flex flex-col justify-between space-y-2">
                <div>
                  <span className="text-[11px] font-semibold text-[var(--accent)]">
                    CHAPTER {ch.num}
                  </span>
                  <h3 className="text-sm font-semibold text-[var(--text)] mt-0.5">
                    {ch.label}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">{ch.question}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-[var(--primary)] group-hover:underline">
                  <span>Open {ch.area}</span>
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
