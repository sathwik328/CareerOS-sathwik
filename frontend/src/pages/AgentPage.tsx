import { useEffect, useState, useCallback } from 'react';
import {
  chatWithAgent,
  getAgentHistory,
  getWeeklyPlan,
  generateWeeklyPlan,
  updateWeeklyTaskStatus,
  proposeRecoveryPlan,
  approveRecoveryPlan,
  type AgentMessage,
  type WeeklyPlanResponse,
  type RecoveryPlan,
} from '../api/agent';
import { apiRequest } from '../api/client';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { EmptyState } from '../components/ui/EmptyState';

interface Proposal {
  id: string;
  agent_name: string;
  title: string;
  rationale: string;
  status: 'pending' | 'approved' | 'rejected';
}

export function AgentPage() {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlanResponse | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [recovery, setRecovery] = useState<RecoveryPlan | null>(null);
  const [input, setInput] = useState('');
  const [recoveryReason, setRecoveryReason] = useState('');
  const [recoveryHours, setRecoveryHours] = useState('3');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [hist, wp, props] = await Promise.all([
        getAgentHistory(),
        getWeeklyPlan(),
        apiRequest<Proposal[]>('/proposals').catch(() => []),
      ]);
      setMessages(hist);
      setWeeklyPlan(wp);
      setProposals(props);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Agent HQ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRunCycle = async () => {
    setError(null);
    try {
      await apiRequest('/agent/weekly-cycle', { method: 'POST' });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run weekly cycle.');
    }
  };

  const handleProposalDecision = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await apiRequest(`/proposals/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update proposal.');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setSending(true);
    setError(null);
    try {
      await chatWithAgent(input.trim());
      setInput('');
      const hist = await getAgentHistory();
      setMessages(hist);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleGenerateWeekly = async () => {
    try {
      const wp = await generateWeeklyPlan();
      setWeeklyPlan(wp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate weekly plan.');
    }
  };

  const handleWeeklyTask = async (taskId: string, status: 'completed' | 'skipped') => {
    try {
      await updateWeeklyTaskStatus(taskId, status);
      const wp = await getWeeklyPlan();
      setWeeklyPlan(wp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update weekly task.');
    }
  };

  const handleProposeRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const rec = await proposeRecoveryPlan(
        recoveryReason.trim() || 'Schedule change',
        Number(recoveryHours) || 0
      );
      setRecovery(rec);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to propose recovery plan.');
    }
  };

  const handleApproveRecovery = async () => {
    if (!recovery) return;
    try {
      const approved = await approveRecoveryPlan(recovery.id);
      setRecovery(approved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve recovery plan.');
    }
  };

  if (loading) return <LoadingState label="Loading Agent HQ..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">
            Chapter 09: Agent HQ &amp; Weekly Cycle
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Explorer, Planner, Scout, Verifier, and Advocate only propose. You approve.
          </p>
        </div>
        <Button onClick={() => void handleRunCycle()}>Run 5-Agent Weekly Cycle</Button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Approvals Queue */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-[var(--text)]">
          Approvals Queue ({proposals.filter((p) => p.status === 'pending').length} pending)
        </h2>
        {proposals.length === 0 ? (
          <EmptyState
            title="No proposals yet"
            description="Run the 5-Agent Weekly Cycle above or report a missed milestone in Roadmap."
          />
        ) : (
          <div className="space-y-2.5">
            {proposals.map((p) => (
              <div
                key={p.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="teal">{p.agent_name}</Badge>
                    <span className="font-medium text-[var(--text)]">{p.title}</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{p.rationale}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={p.status === 'approved' ? 'teal' : p.status === 'rejected' ? 'red' : 'amber'}>
                    {p.status}
                  </Badge>
                  {p.status === 'pending' && (
                    <>
                      <Button size="sm" onClick={() => void handleProposalDecision(p.id, 'approved')}>
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleProposalDecision(p.id, 'rejected')}
                      >
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Conversational Agent */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-[var(--text)]">Ask Career Agent</h2>
        <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <EmptyState
              title="No messages yet"
              description='Ask: "What should I do next?" or "Am I ready for a project?"'
            />
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`p-3 rounded-lg text-sm ${
                  m.role === 'user'
                    ? 'bg-[var(--primary)] text-white ml-8'
                    : 'bg-[var(--surface-2)] border border-[var(--border)] mr-8'
                }`}
              >
                <p>{m.content}</p>
                {m.recommendation && (
                  <p className="mt-2 pt-2 border-t border-[var(--border)] text-xs text-[var(--accent)]">
                    Recommended: {m.recommendation.title} ({m.recommendation.estimated_hours}h)
                  </p>
                )}
              </div>
            ))
          )}
        </div>
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            placeholder="Ask: What should I do next?"
            className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <Button type="submit" disabled={sending}>
            {sending ? 'Thinking...' : 'Ask'}
          </Button>
        </form>
      </Card>

      {/* Weekly Planner */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text)]">Weekly Action Plan</h2>
            {weeklyPlan && (
              <p className="text-xs text-[var(--text-muted)]">
                {weeklyPlan.plan.week_start} to {weeklyPlan.plan.week_end} · Planned:{' '}
                {weeklyPlan.plan.total_planned_hours}h / {weeklyPlan.plan.total_available_hours}h
              </p>
            )}
          </div>
          <Button size="sm" onClick={() => void handleGenerateWeekly()}>
            {weeklyPlan ? 'Regenerate Plan' : 'Generate Weekly Plan'}
          </Button>
        </div>

        {!weeklyPlan ? (
          <EmptyState
            title="No active weekly plan"
            description="Generate a weekly plan sized to your actual weekly availability."
          />
        ) : (
          <div className="space-y-2.5">
            {weeklyPlan.tasks.map((t) => (
              <div
                key={t.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
              >
                <div>
                  <Badge variant="teal">{t.category}</Badge>{' '}
                  <span className="font-medium text-[var(--text)]">{t.title}</span>{' '}
                  <span className="text-xs text-[var(--text-muted)]">({t.estimated_hours}h)</span>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{t.reason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={t.status === 'completed' ? 'teal' : 'neutral'}>
                    {t.status}
                  </Badge>
                  {t.status !== 'completed' && (
                    <>
                      <Button size="sm" onClick={() => void handleWeeklyTask(t.id, 'completed')}>
                        Complete
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleWeeklyTask(t.id, 'skipped')}
                      >
                        Skip
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Adaptive Recovery */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-[var(--text)]">
          Adaptive Recovery Planner
        </h2>
        <form onSubmit={handleProposeRecovery} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Reason (e.g. College exams)"
            className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            value={recoveryReason}
            onChange={(e) => setRecoveryReason(e.target.value)}
            required
          />
          <input
            type="number"
            min={0}
            max={168}
            placeholder="Updated hours"
            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            value={recoveryHours}
            onChange={(e) => setRecoveryHours(e.target.value)}
            required
          />
          <Button type="submit" size="sm" variant="secondary">
            Propose Recovery Plan
          </Button>
        </form>

        {recovery && (
          <div className="rounded-lg border border-[var(--accent)]/30 bg-[var(--accent)]/10 p-3 text-sm space-y-2">
            <p>{recovery.explanation}</p>
            <div className="flex items-center justify-between">
              <Badge variant={recovery.status === 'approved' ? 'teal' : 'amber'}>
                {recovery.status}
              </Badge>
              {recovery.status === 'proposed' && (
                <Button size="sm" onClick={() => void handleApproveRecovery()}>
                  Approve &amp; Apply
                </Button>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
