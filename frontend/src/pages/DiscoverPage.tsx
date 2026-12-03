import { useEffect, useState, useCallback } from 'react';
import {
  getDiscoverySuggestions,
  confirmCareerGoal,
  getExperiments,
  startExperiment,
  completeExperiment,
  getExplorationReport,
  type CareerDirection,
  type ConfirmedGoal,
  type CareerExperiment,
  type ExplorationReport,
} from '../api/discover';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { EmptyState } from '../components/ui/EmptyState';

export function DiscoverPage() {
  const [directions, setDirections] = useState<CareerDirection[]>([]);
  const [aiPowered, setAiPowered] = useState(false);
  const [confirmedGoal, setConfirmedGoal] = useState<ConfirmedGoal | null>(null);
  const [experiments, setExperiments] = useState<CareerExperiment[]>([]);
  const [report, setReport] = useState<ExplorationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeExpId, setActiveExpId] = useState<string | null>(null);
  const [reflections, setReflections] = useState<Record<string, string>>({});
  const [rating, setRating] = useState<number>(4);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sug, exps, rep] = await Promise.all([
        getDiscoverySuggestions(),
        getExperiments(),
        getExplorationReport(),
      ]);
      setDirections(sug.directions);
      setAiPowered(sug.ai_powered);
      setConfirmedGoal(sug.confirmed_goal);
      setExperiments(exps);
      setReport(rep);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Discover data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleConfirmGoal = async (dir: CareerDirection) => {
    try {
      const goal = await confirmCareerGoal(
        dir.title,
        dir.required_skills,
        dir.why_suggested
      );
      setConfirmedGoal(goal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to confirm goal.');
    }
  };

  const handleStartExperiment = async (expId: string) => {
    try {
      await startExperiment(expId);
      setActiveExpId(expId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start experiment.');
    }
  };

  const handleCompleteExperiment = async (exp: CareerExperiment) => {
    setSubmitting(true);
    try {
      await completeExperiment(exp.id, reflections, rating);
      setActiveExpId(null);
      setReflections({});
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete experiment.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Analyzing your profile & experiments..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Discover</h1>
          <p className="text-sm text-[#4B5563] mt-1">
            Compare suggested career directions and test them in the Career Experiment Lab.
          </p>
        </div>
        <Badge variant={aiPowered ? 'teal' : 'neutral'}>
          {aiPowered ? 'AI-Personalized' : 'Profile-Matched'}
        </Badge>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {confirmedGoal && (
        <Card className="border-[#0F766E]/40 bg-[#CCFBF1]/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                Confirmed Career Goal
              </p>
              <h2 className="text-lg font-semibold text-[#111827] mt-0.5">
                {confirmedGoal.title}
              </h2>
            </div>
            <Badge variant="teal">Confirmed</Badge>
          </div>
        </Card>
      )}

      {/* Career Directions Comparison */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#111827]">
          Suggested Career Directions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {directions.map((dir) => {
            const isConfirmed = confirmedGoal?.title === dir.title;
            return (
              <Card key={dir.title} className="flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#111827]">
                      {dir.title}
                    </h3>
                    <Badge variant={isConfirmed ? 'teal' : 'neutral'}>
                      {isConfirmed ? 'Confirmed' : 'Suggested'}
                    </Badge>
                  </div>
                  <p className="text-sm text-[#4B5563]">{dir.summary}</p>
                  <p className="text-xs text-[#0F766E] bg-[#CCFBF1]/30 p-2 rounded-md">
                    {dir.why_suggested}
                  </p>
                  <div>
                    <p className="text-xs font-medium text-[#111827] mb-1">
                      Required Skills:
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {dir.required_skills.map((s) => (
                        <Badge key={s}>{s}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <Button
                  variant={isConfirmed ? 'secondary' : 'primary'}
                  size="sm"
                  disabled={isConfirmed}
                  onClick={() => void handleConfirmGoal(dir)}
                >
                  {isConfirmed ? 'Primary Goal Confirmed' : 'Confirm as Primary Goal'}
                </Button>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Career Experiment Lab */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#111827]">
          Career Experiment Lab
        </h2>
        <div className="grid grid-cols-1 gap-4">
          {experiments.map((exp) => {
            const status = exp.student_progress?.status;
            const isExpanded = activeExpId === exp.id;

            return (
              <Card key={exp.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="teal">{exp.career_field}</Badge>
                      <span className="text-xs text-[#6B7280]">
                        ~{exp.estimated_minutes} mins
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#111827] mt-1">
                      {exp.title}
                    </h3>
                    <p className="text-sm text-[#4B5563] mt-0.5">{exp.description}</p>
                  </div>
                  <div className="shrink-0">
                    {status === 'completed' ? (
                      <Badge variant="teal">
                        Completed ({exp.student_progress?.interest_rating}/5)
                      </Badge>
                    ) : status === 'in_progress' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setActiveExpId(isExpanded ? null : exp.id)}
                      >
                        {isExpanded ? 'Hide Activity' : 'Continue & Complete'}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => void handleStartExperiment(exp.id)}
                      >
                        Start Experiment
                      </Button>
                    )}
                  </div>
                </div>

                {isExpanded && status !== 'completed' && (
                  <div className="pt-4 border-t border-[#E5E7EB] space-y-4">
                    <div className="text-sm space-y-2">
                      <p>
                        <strong>Instructions:</strong> {exp.instructions}
                      </p>
                      <p>
                        <strong>Practical Activity:</strong> {exp.practical_activity}
                      </p>
                    </div>
                    <div className="space-y-3">
                      {exp.reflection_questions.map((q) => (
                        <div key={q} className="space-y-1">
                          <label className="block text-xs font-medium text-[#111827]">
                            {q}
                          </label>
                          <input
                            type="text"
                            className="w-full rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-sm"
                            value={reflections[q] ?? ''}
                            onChange={(e) =>
                              setReflections((prev) => ({ ...prev, [q]: e.target.value }))
                            }
                          />
                        </div>
                      ))}
                      <div className="flex items-center gap-3">
                        <label className="text-xs font-medium text-[#111827]">
                          Interest Rating (1–5):
                        </label>
                        <select
                          value={rating}
                          onChange={(e) => setRating(Number(e.target.value))}
                          className="rounded-lg border border-[#E5E7EB] px-2.5 py-1 text-sm"
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      disabled={submitting}
                      onClick={() => void handleCompleteExperiment(exp)}
                    >
                      {submitting ? 'Submitting...' : 'Mark Experiment Complete'}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Career Exploration Report */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#111827]">
          Career Exploration Report
        </h2>
        <Card>
          {report && report.completed_count > 0 ? (
            <div className="space-y-2 text-sm">
              <p>
                <strong>Completed Experiments:</strong> {report.completed_count}
              </p>
              <p>
                <strong>Fields Explored:</strong> {report.fields_explored.join(', ')}
              </p>
              <p>
                <strong>Average Interest Rating:</strong>{' '}
                {report.average_interest_rating} / 5
              </p>
            </div>
          ) : (
            <EmptyState
              title="No completed experiments yet"
              description="Complete at least one experiment in the Career Experiment Lab to generate your exploration report."
            />
          )}
        </Card>
      </section>
    </div>
  );
}
