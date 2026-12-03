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
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { EmptyState } from '../components/ui/EmptyState';

export function AgentPage() {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlanResponse | null>(null);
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
      const [hist, wp] = await Promise.all([getAgentHistory(), getWeeklyPlan()]);
      setMessages(hist);
      setWeeklyPlan(wp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Career Agent.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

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

  const handleWeeklyTask = async (
    taskId: string,
    status: 'completed' | 'skipped'
  ) => {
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

  if (loading) return <LoadingState label="Loading Career Agent & Weekly Planner..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Career Agent & Weekly Planner</h1>
        <p className="text-sm text-[#4B5563] mt-1">
          Context-aware guidance backed by your profile, roadmap, skills, and weekly availability.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Conversational Agent */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-[#111827]">Ask Career Agent</h2>
        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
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
                    ? 'bg-[#CCFBF1]/40 text-[#111827] ml-8'
                    : 'bg-[#FAF9F6] border border-[#E5E7EB] mr-8'
                }`}
              >
                <p>{m.content}</p>
                {m.recommendation && (
                  <div className="mt-2 pt-2 border-t border-[#E5E7EB] text-xs space-y-1">
                    <p className="font-semibold text-[#0F766E]">
                      Recommended: {m.recommendation.title} ({m.recommendation.estimated_hours}h)
                    </p>
                    <p className="text-[#4B5563]">
                      Based on: {m.recommendation.based_on.join(', ')}
                    </p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            placeholder="Ask: What should I do next?"
            className="flex-1 rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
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
            <h2 className="text-base font-semibold text-[#111827]">Weekly Action Plan</h2>
            {weeklyPlan && (
              <p className="text-xs text-[#4B5563]">
                {weeklyPlan.plan.week_start} to {weeklyPlan.plan.week_end} · Planned:{' '}
                {weeklyPlan.plan.total_planned_hours}h / {weeklyPlan.plan.total_available_hours}h available
              </p>
            )}
          </div>
          <Button size="sm" onClick={() => void handleGenerateWeekly()}>
            {weeklyPlan ? 'Regenerate Weekly Plan' : 'Generate Weekly Plan'}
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
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] p-3 text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="teal">{t.category}</Badge>
                    <span className="font-medium text-[#111827]">{t.title}</span>
                    <span className="text-xs text-[#6B7280]">({t.estimated_hours}h)</span>
                  </div>
                  <p className="text-xs text-[#4B5563] mt-1">{t.reason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={t.status === 'completed' ? 'teal' : 'neutral'}>
                    {t.status}
                  </Badge>
                  {t.status !== 'completed' && (
                    <>
                      <Button
                        size="sm"
                        onClick={() => void handleWeeklyTask(t.id, 'completed')}
                      >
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

      {/* Adaptive Recovery Planner */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-[#111827]">
          Adaptive Recovery Planner
        </h2>
        <p className="text-xs text-[#4B5563]">
          Fell behind due to exams or schedule changes? Propose a realistic revised plan without losing completed work.
        </p>
        <form onSubmit={handleProposeRecovery} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Reason (e.g. College exams)"
            className="sm:col-span-2 rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
            value={recoveryReason}
            onChange={(e) => setRecoveryReason(e.target.value)}
            required
          />
          <input
            type="number"
            min={0}
            max={168}
            placeholder="Updated hours"
            className="rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
            value={recoveryHours}
            onChange={(e) => setRecoveryHours(e.target.value)}
            required
          />
          <Button type="submit" size="sm" variant="secondary">
            Propose Recovery Plan
          </Button>
        </form>

        {recovery && (
          <div className="rounded-lg border border-[#0F766E]/30 bg-[#CCFBF1]/20 p-3 text-sm space-y-2">
            <p>{recovery.explanation}</p>
            <div className="flex items-center justify-between">
              <Badge variant={recovery.status === 'approved' ? 'teal' : 'amber'}>
                {recovery.status}
              </Badge>
              {recovery.status === 'proposed' && (
                <Button size="sm" onClick={() => void handleApproveRecovery()}>
                  Approve & Apply
                </Button>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
