import { useEffect, useState, useCallback } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  getOpportunities,
  saveOpportunity,
  unsaveOpportunity,
  type Opportunity,
} from '../api/opportunities';
import { apiRequest } from '../api/client';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { EmptyState } from '../components/ui/EmptyState';

interface TrackedApplication {
  id: string;
  title: string;
  organizer: string;
  category: string;
  deadline: string | null;
  status: 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';
}

function formatDeadline(deadline: string | null): string {
  if (!deadline) return 'No fixed deadline';
  const diffDays = Math.ceil(
    (new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === -1) return 'Closed yesterday';
  if (diffDays < -1) return `Closed ${Math.abs(diffDays)} days ago`;
  if (diffDays === 0) return 'Due today';
  return `${diffDays} days left`;
}

export function OpportunitiesPage() {
  const [items, setItems] = useState<Opportunity[]>([]);
  const [apps, setApps] = useState<TrackedApplication[]>([]);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [opps, tracked] = await Promise.all([
        getOpportunities(category),
        apiRequest<TrackedApplication[]>('/applications').catch(() => []),
      ]);
      setItems(opps);
      setApps(tracked);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load opportunities.');
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleSave = async (opp: Opportunity) => {
    try {
      if (opp.is_saved) {
        await unsaveOpportunity(opp.id);
      } else {
        await saveOpportunity(opp.id);
        await apiRequest('/applications', {
          method: 'POST',
          body: JSON.stringify({
            title: opp.title,
            organizer: opp.organizer,
            category: opp.opportunity_type,
            deadline: opp.deadline ? opp.deadline.slice(0, 10) : null,
            url: opp.official_url,
            status: 'saved',
          }),
        }).catch(() => {});
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update saved status.');
    }
  };

  const handleStatusChange = async (id: string, status: TrackedApplication['status']) => {
    try {
      await apiRequest(`/applications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update application.');
    }
  };

  if (loading) return <LoadingState label="Loading opportunities & tracker..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">
            Opportunities &amp; Application Tracker
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Sample/demo records are clearly labeled. Track applications from saved to offer.
          </p>
        </div>
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)]"
        >
          <option value="all">All Categories</option>
          <option value="hackathon">Hackathons</option>
          <option value="competition">Competitions</option>
          <option value="workshop">Workshops</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Application Tracker */}
      <Card className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--text)]">
          Application Tracker ({apps.length})
        </h2>
        {apps.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            Save any opportunity below to track it through saved → applied → interview → offer.
          </p>
        ) : (
          <div className="space-y-2">
            {apps.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
              >
                <div>
                  <span className="font-medium text-[var(--text)]">{a.title}</span>
                  <span className="text-xs text-[var(--text-muted)] ml-2">
                    {formatDeadline(a.deadline)}
                  </span>
                </div>
                <select
                  aria-label={`Status for ${a.title}`}
                  value={a.status}
                  onChange={(e) =>
                    void handleStatusChange(a.id, e.target.value as TrackedApplication['status'])
                  }
                  className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--text)]"
                >
                  {['saved', 'applied', 'interview', 'offer', 'rejected'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </Card>

      {items.length === 0 ? (
        <Card>
          <EmptyState
            title="No opportunities found"
            description="Try another category filter."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((opp) => (
            <Card key={opp.id} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="teal">{opp.opportunity_type}</Badge>
                    <Badge variant={opp.verification_status === 'verified' ? 'teal' : 'amber'}>
                      {opp.verification_status === 'sample_demo'
                        ? 'Sample Demo Data'
                        : opp.verification_status}
                    </Badge>
                  </div>
                  <h2 className="text-base font-semibold text-[var(--text)] mt-1">
                    {opp.title}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Organizer: {opp.organizer} · {opp.location_mode}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={opp.is_saved ? 'secondary' : 'primary'}
                  onClick={() => void toggleSave(opp)}
                >
                  {opp.is_saved ? 'Saved ✓' : 'Save & Track'}
                </Button>
              </div>
              <p className="text-sm text-[var(--text-muted)]">{opp.description}</p>
              <p className="text-xs text-[var(--text-muted)]">
                <strong>Eligibility:</strong> {opp.eligibility_criteria}
              </p>
              <a
                href={opp.official_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
              >
                <span>Official Source</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
