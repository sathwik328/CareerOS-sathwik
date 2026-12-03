import { useEffect, useState, useCallback } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  getSkillGap,
  getLearningTasks,
  generateLearningTasks,
  updateLearningTaskStatus,
  type SkillGapAnalysis,
  type LearningTask,
} from '../api/learning';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { EmptyState } from '../components/ui/EmptyState';

export function LearnPage() {
  const [gap, setGap] = useState<SkillGapAnalysis | null>(null);
  const [tasks, setTasks] = useState<LearningTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [g, t] = await Promise.all([getSkillGap(), getLearningTasks()]);
      setGap(g);
      setTasks(t);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load learning data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      await generateLearningTasks();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate learning tasks.');
    } finally {
      setGenerating(false);
    }
  };

  const handleStatusChange = async (
    taskId: string,
    status: 'in_progress' | 'completed'
  ) => {
    try {
      await updateLearningTaskStatus(taskId, status);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update task.');
    }
  };

  if (loading) return <LoadingState label="Analyzing skill gaps & learning tasks..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Learn & Upskill</h1>
          <p className="text-sm text-[#4B5563] mt-1">
            Skill-gap analysis and actionable learning tasks matched to your weekly hours.
          </p>
        </div>
        <Button onClick={() => void handleGenerate()} disabled={generating}>
          {generating ? 'Generating...' : 'Generate Learning Tasks'}
        </Button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {gap && (
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-[#111827]">
            Skill-Gap Analysis {gap.career_goal ? `for ${gap.career_goal}` : ''}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs font-medium text-[#4B5563] mb-1.5">
                Skills You Know
              </p>
              <div className="flex flex-wrap gap-1.5">
                {gap.known_skills.length ? (
                  gap.known_skills.map((s) => (
                    <Badge key={s} variant="teal">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-[#6B7280]">None recorded yet.</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-[#4B5563] mb-1.5">
                Skills to Develop
              </p>
              <div className="flex flex-wrap gap-1.5">
                {gap.missing_skills.length ? (
                  gap.missing_skills.map((s) => (
                    <Badge key={s} variant="amber">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-[#6B7280]">
                    Confirm a career goal in Discover to see required skills.
                  </span>
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      {tasks.length === 0 ? (
        <Card>
          <EmptyState
            title="No learning tasks generated yet"
            description="Click Generate Learning Tasks after confirming a career goal in Discover."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <Card key={task.id} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="teal">{task.skill_name}</Badge>
                    <span className="text-xs text-[#6B7280]">
                      {task.level} · {task.estimated_hours}h
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#111827] mt-1">
                    {task.title}
                  </h3>
                </div>
                <Badge
                  variant={
                    task.status === 'completed'
                      ? 'teal'
                      : task.status === 'in_progress'
                      ? 'amber'
                      : 'neutral'
                  }
                >
                  {task.status.replace('_', ' ')}
                </Badge>
              </div>

              <p className="text-sm text-[#4B5563]">{task.learning_objective}</p>
              <p className="text-xs text-[#0F766E] bg-[#CCFBF1]/30 p-2 rounded-md">
                <strong>Why:</strong> {task.reason}
              </p>
              <p className="text-xs text-[#4B5563]">
                <strong>Practical Exercise:</strong> {task.practical_exercise}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5E7EB]">
                {task.resource_url ? (
                  <a
                    href={task.resource_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
                  >
                    <span>{task.resource_title ?? 'Learning Resource'}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span />
                )}

                <div className="flex gap-2">
                  {task.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleStatusChange(task.id, 'in_progress')}
                    >
                      Start Task
                    </Button>
                  )}
                  {task.status !== 'completed' && (
                    <Button
                      size="sm"
                      onClick={() => void handleStatusChange(task.id, 'completed')}
                    >
                      Mark Complete
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
