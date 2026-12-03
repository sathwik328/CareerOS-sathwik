import { useEffect, useState, useCallback } from 'react';
import {
  getProjectRecommendations,
  getStudentProjects,
  addProject,
  updateProject,
  updateProjectMilestone,
  type ProjectRecommendation,
  type StudentProject,
} from '../api/projects';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { EmptyState } from '../components/ui/EmptyState';

export function ProjectsPage() {
  const [recommendations, setRecommendations] = useState<ProjectRecommendation[]>([]);
  const [projects, setProjects] = useState<StudentProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [githubInputs, setGithubInputs] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rec, mine] = await Promise.all([
        getProjectRecommendations(),
        getStudentProjects(),
      ]);
      setRecommendations(rec.recommendations);
      setProjects(mine);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAdd = async (rec: ProjectRecommendation) => {
    try {
      await addProject(rec);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add project.');
    }
  };

  const handleSaveGithub = async (projectId: string) => {
    const url = (githubInputs[projectId] ?? '').trim();
    if (!url) return;
    try {
      await updateProject(projectId, { github_url: url });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid GitHub URL.');
    }
  };

  const handleCompleteProject = async (projectId: string) => {
    try {
      await updateProject(projectId, {
        status: 'completed',
        completion_evidence: 'Completed project milestones and submitted repository.',
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete project.');
    }
  };

  const handleToggleMilestone = async (
    projectId: string,
    milestoneId: string,
    current: string
  ) => {
    try {
      await updateProjectMilestone(
        projectId,
        milestoneId,
        current === 'completed' ? 'in_progress' : 'completed'
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update milestone.');
    }
  };

  if (loading) return <LoadingState label="Loading project workspace..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">My Projects</h1>
        <p className="text-sm text-[#4B5563] mt-1">
          Build skill-matched projects, track milestones, and showcase your GitHub repositories.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#111827]">Active & Completed Projects</h2>
        {projects.length === 0 ? (
          <Card>
            <EmptyState
              title="No projects in your workspace yet"
              description="Select a skill-matched project recommendation below to start building."
            />
          </Card>
        ) : (
          <div className="space-y-4">
            {projects.map((p) => (
              <Card key={p.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="teal">{p.difficulty}</Badge>
                      <span className="text-xs text-[#6B7280]">{p.career_field}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#111827] mt-1">{p.title}</h3>
                  </div>
                  <Badge variant={p.status === 'completed' ? 'teal' : 'amber'}>
                    {p.status}
                  </Badge>
                </div>

                <p className="text-sm text-[#4B5563]">{p.description}</p>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#111827]">Project Milestones:</p>
                  {p.milestones.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
                    >
                      <span className={m.status === 'completed' ? 'line-through text-[#6B7280]' : ''}>
                        {m.title}
                      </span>
                      <Button
                        size="sm"
                        variant={m.status === 'completed' ? 'secondary' : 'primary'}
                        onClick={() => void handleToggleMilestone(p.id, m.id, m.status)}
                      >
                        {m.status === 'completed' ? 'Completed' : 'Mark Done'}
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#E5E7EB] flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    placeholder={p.github_url ?? 'https://github.com/username/repo'}
                    className="flex-1 rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-sm"
                    value={githubInputs[p.id] ?? ''}
                    onChange={(e) =>
                      setGithubInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                  />
                  <Button size="sm" variant="secondary" onClick={() => void handleSaveGithub(p.id)}>
                    Save GitHub URL
                  </Button>
                  {p.status !== 'completed' && (
                    <Button size="sm" onClick={() => void handleCompleteProject(p.id)}>
                      Complete Project
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#111827]">Recommended Projects</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recommendations.map((rec) => (
            <Card key={rec.title} className="flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="teal">{rec.difficulty}</Badge>
                  <span className="text-xs text-[#6B7280]">~{rec.estimated_hours}h</span>
                </div>
                <h3 className="text-base font-semibold text-[#111827]">{rec.title}</h3>
                <p className="text-sm text-[#4B5563]">{rec.description}</p>
                <p className="text-xs text-[#0F766E] bg-[#CCFBF1]/30 p-2 rounded-md">
                  {rec.reason}
                </p>
              </div>
              <Button size="sm" onClick={() => void handleAdd(rec)}>
                Add to My Projects
              </Button>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
