import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  getCurrentRoadmap,
  generateRoadmap,
  completeMilestone,
  type RoadmapResponse,
  type RoadmapMilestone,
} from '../api/roadmap';
import { apiRequest } from '../api/client';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { EmptyState } from '../components/ui/EmptyState';

export function RoadmapPage() {
  const [data, setData] = useState<RoadmapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evidenceMap, setEvidenceMap] = useState<Record<string, string>>({});

  const loadRoadmap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCurrentRoadmap();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load roadmap.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRoadmap();
  }, [loadRoadmap]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await generateRoadmap();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const handleComplete = async (m: RoadmapMilestone) => {
    const evidence = (evidenceMap[m.id] ?? '').trim();
    if (evidence.length < 3) {
      setError('Please enter completion evidence before marking a milestone complete.');
      return;
    }
    try {
      await completeMilestone(m.id, evidence);
      await loadRoadmap();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete milestone.');
    }
  };

  const handleMissMilestone = async (m: RoadmapMilestone) => {
    try {
      await apiRequest(`/roadmaps/milestones/${m.id}/miss`, { method: 'POST' });
      setError('Reroute proposal created in Agent HQ (pending your approval).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create reroute proposal.');
    }
  };

  if (loading) return <LoadingState label="Loading your roadmap..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">My Roadmap</h1>
          <p className="text-sm text-[#4B5563] mt-1">
            Structured short, medium, and long-term milestones tailored to your profile.
          </p>
        </div>
        <Button onClick={() => void handleGenerate()} disabled={generating}>
          {generating
            ? 'Generating...'
            : data
            ? 'Refresh Roadmap'
            : 'Generate Roadmap'}
        </Button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {!data ? (
        <Card>
          <EmptyState
            title="No roadmap generated yet"
            description="Confirm a career goal in Discover first, then click Generate Roadmap to build your personalized milestones."
            action={
              <Link to="/discover">
                <Button variant="secondary" size="sm">
                  Go to Discover
                </Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="space-y-5">
          <Card className="bg-[#CCFBF1]/20 border-[#0F766E]/30">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                  Target Career Goal
                </p>
                <h2 className="text-lg font-semibold text-[#111827]">
                  {data.roadmap.career_goal_title}
                </h2>
              </div>
              <Badge variant={data.roadmap.ai_powered ? 'teal' : 'neutral'}>
                {data.roadmap.ai_powered ? 'AI-Generated' : 'Profile-Matched'}
              </Badge>
            </div>
          </Card>

          <div className="relative pl-6 border-l-2 border-[#CCFBF1] space-y-5">
            {data.milestones.map((m, idx) => (
              <Card key={m.id} className="relative space-y-3">
                <span
                  className={`absolute -left-[31px] top-6 h-3.5 w-3.5 rounded-full border-2 border-white ${
                    m.status === 'completed'
                      ? 'bg-[#0F766E]'
                      : m.status === 'in_progress'
                      ? 'bg-amber-500'
                      : 'bg-[#D1D5DB]'
                  }`}
                  aria-hidden="true"
                />
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral">
                      {idx + 1}. {m.horizon.replace('_', ' ').toUpperCase()}
                    </Badge>
                    <h3 className="text-base font-semibold text-[#111827]">{m.title}</h3>
                  </div>
                  <Badge
                    variant={
                      m.status === 'completed'
                        ? 'teal'
                        : m.status === 'in_progress'
                        ? 'amber'
                        : 'neutral'
                    }
                  >
                    {m.status.replace('_', ' ')}
                  </Badge>
                </div>

                <p className="text-sm text-[#4B5563]">{m.description}</p>
                <p className="text-xs text-[#0F766E] bg-[#CCFBF1]/30 p-2 rounded-md">
                  <strong>Why:</strong> {m.reason}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {m.required_skills.map((s) => (
                    <Badge key={s}>{s}</Badge>
                  ))}
                </div>

                <p className="text-xs text-[#4B5563]">
                  <strong>Expected Outcome:</strong> {m.expected_outcome}
                </p>

                {m.status === 'completed' ? (
                  <p className="text-xs text-[#0F766E]">
                    <strong>Evidence:</strong> {m.completion_evidence}
                  </p>
                ) : (
                  <div className="pt-3 border-t border-[#E5E7EB] flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Enter completion evidence (e.g. GitHub repo URL or summary)"
                      className="flex-1 rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-sm"
                      value={evidenceMap[m.id] ?? ''}
                      onChange={(e) =>
                        setEvidenceMap((prev) => ({ ...prev, [m.id]: e.target.value }))
                      }
                    />
                    <Button size="sm" onClick={() => void handleComplete(m)}>
                      Mark Complete
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleMissMilestone(m)}
                    >
                      Missed — Propose Reroute
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
