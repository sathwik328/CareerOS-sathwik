import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getBaseCamp,
  getInterviewSessions,
  loadDemoPersona,
  planMyDay,
  type BaseCampSummary,
  type InterviewSession,
} from '../api/chapters';
import { getSkillPassport, type SkillPassport } from '../api/skillproof';
import { apiRequest } from '../api/client';
import { CHAPTERS } from '../config/chapters';
import { Button } from '../components/ui/Button';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';

interface Proposal {
  id: string;
  agent_name: string;
  title: string;
  rationale: string;
  status: 'pending' | 'approved' | 'rejected';
}

const WEIGHTS: Array<[string, string, number, string]> = [
  ['direction', 'Direction', 15, 'a path is chosen'],
  ['proven_skills', 'Proven skills', 25, 'verified skills'],
  ['roadmap', 'Roadmap', 20, 'milestones done'],
  ['apps', 'Applications', 15, 'applications sent'],
  ['interview', 'Interview', 15, 'latest mock score'],
  ['resume', 'Resume', 10, 'identity kit ready'],
];

const AREAS = [
  ['Discover', 'Quiz, test drives, futures', '/test-drive'],
  ['Roadmap', 'Milestones and reroutes', '/roadmap'],
  ['Learn', 'Gaps, courses, daily plan', '/learn'],
  ['Build', 'Projects and proof', '/proof'],
  ['Opportunities', 'Hackathons, aid, internships', '/opportunities'],
  ['Identity', 'Resume, pitch, mock interviews', '/resume'],
  ['Jobs', 'Hireability and tracker', '/gap'],
  ['Agent', 'Weekly plan with approvals', '/agent'],
];

export function BaseCampPage() {
  const { student, profile, refreshProfile, logout } = useAuth();
  const [summary, setSummary] = useState<BaseCampSummary | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [passport, setPassport] = useState<SkillPassport | null>(null);
  const [interviews, setInterviews] = useState<InterviewSession[]>([]);
  const [mins, setMins] = useState<15 | 30 | 60 | 120>(30);
  const [dayPlan, setDayPlan] = useState<{
    focus: string;
    tasks: Array<{ title: string; minutes: number; why: string; href: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bc, props, sp, iv, dp] = await Promise.all([
        getBaseCamp(),
        apiRequest<Proposal[]>('/proposals').catch(() => []),
        getSkillPassport().catch(() => null),
        getInterviewSessions().catch(() => []),
        planMyDay(mins).catch(() => null),
      ]);
      setSummary(bc);
      setProposals(props.filter((p) => p.status === 'pending'));
      setPassport(sp);
      setInterviews(iv);
      setDayPlan(dp);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load Base Camp.');
    } finally {
      setLoading(false);
    }
  }, [mins]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handlePlanMins = async (m: 15 | 30 | 60 | 120) => {
    setMins(m);
    try {
      const dp = await planMyDay(m);
      setDayPlan(dp);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to plan day.');
    }
  };

  const handleProposal = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await apiRequest(`/proposals/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update proposal.');
    }
  };

  const handleDemo = async (persona: 'ananya' | 'rohit') => {
    try {
      await loadDemoPersona(persona);
      await refreshProfile();
      await loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load demo persona.');
    }
  };

  if (loading) return <LoadingState label="Loading Base Camp..." />;

  const score = summary?.readiness.total ?? 0;
  const breakdown = summary?.readiness.breakdown ?? {};
  const nextChapter = !profile?.onboarding_completed
    ? CHAPTERS[0]
    : !summary?.counts.has_chosen_path
    ? CHAPTERS[2]
    : summary?.counts.total_milestones === 0
    ? CHAPTERS[3]
    : summary?.counts.verified_skills === 0
    ? CHAPTERS[4]
    : CHAPTERS[8];

  const firstName = (student?.display_name ?? 'Student').split(' ')[0];
  const isSample = student?.display_name?.includes('Sample Persona');

  // Compute biggest room to grow for "Why X?"
  const breakdownMap: Record<string, number> = {
    direction: breakdown.direction ?? 0,
    proven_skills: breakdown.proven_skills ?? 0,
    roadmap: breakdown.roadmap ?? 0,
    apps: breakdown.applications ?? 0,
    interview: breakdown.interview ?? 0,
    resume: breakdown.resume ?? 0,
  };
  const bestRoom = WEIGHTS.map(([key, label, max, hint]) => ({
    label,
    room: max - (breakdownMap[key] ?? 0),
    hint,
  })).sort((a, b) => b.room - a.room)[0];

  return (
    <div className="space-y-5">
      <div>
        <p className="font-mono-label">Base Camp · {nextChapter.num} of 09</p>
        <h1 className="text-3xl font-bold mt-1">
          Hello, {firstName}. Here is where you are.
        </h1>
      </div>

      {/* Demo Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm">
        <span>
          {isSample ? (
            <>
              You are viewing a <strong>sample student</strong>. All data here is sample data.
            </>
          ) : (
            'Want to explore a full journey? Load a sample student:'
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => void handleDemo('ananya')}>
            Ananya
          </Button>
          <Button size="sm" variant="secondary" onClick={() => void handleDemo('rohit')}>
            Rohit
          </Button>
          {isSample && (
            <Button size="sm" onClick={() => void logout()}>
              Back to my profile
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* 6-column Bento Grid matching careeros-preview.html */}
      <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
        {/* Up Next Card (4 cols) */}
        <div
          className="lg:col-span-4 rounded-[20px] p-5 text-[var(--on-primary)] flex flex-col justify-between"
          style={{
            background:
              'linear-gradient(135deg, var(--primary), color-mix(in srgb, var(--primary) 55%, var(--accent)))',
          }}
        >
          <div>
            <p className="font-mono-label text-inherit opacity-80">
              Up next · Chapter {nextChapter.num}
            </p>
            <h2 className="text-2xl font-bold mt-1">{nextChapter.question}</h2>
            <p className="text-sm opacity-90 mt-1">
              {nextChapter.label} — {nextChapter.area}
            </p>
          </div>
          <div className="mt-4">
            <Link
              to={nextChapter.href}
              className="inline-flex items-center px-4 py-2 rounded-xl bg-[var(--on-primary)] text-[var(--primary)] font-semibold text-sm"
            >
              Open chapter
            </Link>
          </div>
        </div>

        {/* Next Milestone (2 cols) */}
        <div className="lg:col-span-2 bg-[var(--surface)] border border-[var(--border)] rounded-[20px] p-5">
          <h2 className="text-base font-bold">Next milestone</h2>
          <p className="text-xs text-[var(--muted)] mb-3">
            {summary?.next_milestone ? summary.next_milestone.status.replace('_', ' ') : 'Pending'}
          </p>
          <p className="font-semibold text-base">
            {summary?.next_milestone?.title ?? 'No milestone yet'}
          </p>
          <p className="text-xs text-[var(--muted)] mt-1">
            {summary?.next_milestone
              ? 'Open Roadmap to submit completion evidence.'
              : 'Generate your roadmap in Chapter 04.'}
          </p>
        </div>

        {/* Career Readiness Ring (4 cols) */}
        <div className="lg:col-span-4 bg-[var(--surface)] border border-[var(--border)] rounded-[20px] p-5">
          <h2 className="text-base font-bold">Career readiness</h2>
          <p className="text-xs text-[var(--muted)] mb-4">{summary?.readiness.caption}</p>

          <div className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-5 items-center">
            <div className="relative w-[130px] h-[130px] mx-auto sm:mx-0">
              <svg viewBox="0 0 130 130" className="w-[130px] h-[130px] -rotate-90">
                <circle cx="65" cy="65" r="54" fill="none" stroke="var(--surface-2)" strokeWidth="12" />
                <circle
                  cx="65"
                  cy="65"
                  r="54"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray="339.3"
                  strokeDashoffset={339.3 * (1 - score / 100)}
                  className="transition-all duration-700"
                />
              </svg>
              <b className="absolute inset-0 grid place-items-center text-3xl font-bold">
                {score}
              </b>
            </div>

            <div className="space-y-2">
              {WEIGHTS.map(([key, label, max]) => {
                const val = breakdownMap[key] ?? 0;
                return (
                  <div
                    key={key}
                    className="grid grid-cols-[7.5rem_1fr_2.6rem] gap-2 items-center text-xs"
                  >
                    <span>{label}</span>
                    <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--primary)]"
                        style={{ width: `${Math.min(100, (val / max) * 100)}%` }}
                      />
                    </div>
                    <span className="font-mono text-[var(--muted)] text-right">
                      {Math.round(val)}/{max}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-[var(--muted)] border-t border-dashed border-[var(--border)] pt-3 mt-4">
            <strong>Why {score}?</strong> Biggest room to grow: <strong>{bestRoom.label}</strong>,
            worth up to {Math.round(bestRoom.room)} more points ({bestRoom.hint}).
          </p>
        </div>

        {/* Approvals Waiting (2 cols) */}
        <div className="lg:col-span-2 bg-[var(--surface)] border border-[var(--border)] rounded-[20px] p-5">
          <h2 className="text-base font-bold">Approvals waiting</h2>
          <p className="text-xs text-[var(--muted)] mb-3">Agents only propose. You decide.</p>
          {proposals.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">
              Nothing waiting. Run the 5-Agent Weekly Cycle in Agent HQ.
            </p>
          ) : (
            <div className="space-y-3">
              {proposals.slice(0, 2).map((p) => (
                <div key={p.id} className="border-t border-[var(--border)] pt-2.5 first:border-t-0 first:pt-0">
                  <span className="inline-block px-2 py-0.5 rounded bg-[var(--surface-2)] text-[var(--warm)] text-[11px] font-mono">
                    {p.agent_name}
                  </span>
                  <p className="font-semibold text-xs mt-1">{p.title}</p>
                  <div className="flex gap-2 mt-2">
                    <Button size="sm" onClick={() => void handleProposal(p.id, 'approved')}>
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleProposal(p.id, 'rejected')}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Plan My Day (3 cols) */}
        <div className="lg:col-span-3 bg-[var(--surface)] border border-[var(--border)] rounded-[20px] p-5 space-y-3">
          <div>
            <h2 className="text-base font-bold">Plan my day</h2>
            <p className="text-xs text-[var(--muted)]">How much time do you have today?</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {([15, 30, 60, 120] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mins === m}
                onClick={() => void handlePlanMins(m)}
                className={`px-3 py-1 rounded-full text-xs border cursor-pointer ${
                  mins === m
                    ? 'bg-[var(--primary)] border-[var(--primary)] text-[var(--on-primary)]'
                    : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)]'
                }`}
              >
                {m < 60 ? `${m} min` : `${m / 60} hr`}
              </button>
            ))}
          </div>
          {dayPlan && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-[var(--accent)]">{dayPlan.focus}</p>
              {dayPlan.tasks.map((t, i) => (
                <Link
                  key={i}
                  to={t.href}
                  className="flex gap-3 py-2 border-t border-[var(--border)] text-xs hover:text-[var(--accent)]"
                >
                  <span className="font-mono text-[var(--accent)] w-12 shrink-0">{t.minutes} min</span>
                  <span>
                    <strong className="block text-[var(--text)]">{t.title}</strong>
                    <span className="text-[var(--muted)]">{t.why}</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Deadlines (3 cols) */}
        <div className="lg:col-span-3 bg-[var(--surface)] border border-[var(--border)] rounded-[20px] p-5 space-y-3">
          <div>
            <h2 className="text-base font-bold">Deadlines</h2>
            <p className="text-xs text-[var(--muted)]">Tracked applications</p>
          </div>
          {summary && summary.deadlines.length > 0 ? (
            <div className="divide-y divide-[var(--border)] text-sm">
              {summary.deadlines.slice(0, 4).map((d) => (
                <div key={d.id} className="py-2 flex justify-between gap-3">
                  <span>{d.title}</span>
                  <span className="text-xs text-[var(--muted)]">
                    {d.deadline ?? d.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--muted)]">Nothing due in the next two weeks.</p>
          )}
          <Link to="/opportunities" className="inline-block">
            <Button size="sm" variant="secondary">
              Track an application
            </Button>
          </Link>
        </div>

        {/* Verified Skills (2 cols) */}
        <div className="lg:col-span-2 bg-[var(--surface)] border border-[var(--border)] rounded-[20px] p-5">
          <h2 className="text-base font-bold">Verified skills</h2>
          <p className="text-xs text-[var(--muted)] mb-3">Proof, not claims</p>
          {passport && passport.skills.length > 0 ? (
            <div className="divide-y divide-[var(--border)] text-xs">
              {passport.skills.slice(0, 4).map((s) => (
                <div key={s.id} className="py-1.5 flex justify-between">
                  <span>{s.skill_name}</span>
                  <span className="font-mono text-[var(--accent)]">{s.stage}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--muted)]">
              Verify your first skill in Proof of Work.
            </p>
          )}
        </div>

        {/* Latest Mock Interview (2 cols) */}
        <div className="lg:col-span-2 bg-[var(--surface)] border border-[var(--border)] rounded-[20px] p-5">
          <h2 className="text-base font-bold">Latest mock interview</h2>
          <p className="text-xs text-[var(--muted)] mb-3">
            {interviews.length ? `${interviews[0].role} (${interviews[0].level})` : 'None yet'}
          </p>
          {interviews.length > 0 ? (
            <p className="text-lg font-bold text-[var(--accent)]">
              {interviews[0].average_score} / 10
            </p>
          ) : (
            <p className="text-xs text-[var(--muted)]">
              Practice 5 questions in Interview Coach.
            </p>
          )}
        </div>

        {/* Why This Route (2 cols) */}
        <div className="lg:col-span-2 bg-[var(--surface)] border border-[var(--border)] rounded-[20px] p-5">
          <h2 className="text-base font-bold">Why this route?</h2>
          <p className="text-xs text-[var(--muted)] mb-2">Traceable reasoning</p>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            {profile?.onboarding_completed
              ? `Tailored to ${profile.education_level ?? 'your stage'} and ${
                  profile.known_skills.length
                } recorded skill(s).`
              : 'Complete onboarding to see your personalized reasoning.'}
          </p>
        </div>

        {/* 8 Area Cards (6 cols) */}
        <div className="lg:col-span-6 bg-[var(--surface)] border border-[var(--border)] rounded-[20px] p-5">
          <h2 className="text-base font-bold">Your Career OS, area by area</h2>
          <p className="text-xs text-[var(--muted)] mb-4">
            From choosing a stream to landing the job.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {AREAS.map(([title, sub, href]) => (
              <Link
                key={title}
                to={href}
                className="block rounded-xl bg-[var(--surface-2)] border border-[var(--border)] p-3.5 hover:border-[var(--primary)] transition-colors"
              >
                <strong className="block text-sm font-bold">{title}</strong>
                <span className="text-xs text-[var(--muted)]">{sub}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
