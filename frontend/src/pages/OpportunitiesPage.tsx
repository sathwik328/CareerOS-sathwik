import { useEffect, useState, useCallback } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  getOpportunities,
  saveOpportunity,
  unsaveOpportunity,
  type Opportunity,
} from '../api/opportunities';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { EmptyState } from '../components/ui/EmptyState';

export function OpportunitiesPage() {
  const [items, setItems] = useState<Opportunity[]>([]);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getOpportunities(category);
      setItems(data);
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
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update saved status.');
    }
  };

  if (loading) return <LoadingState label="Loading opportunities..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Opportunities</h1>
          <p className="text-sm text-[#4B5563] mt-1">
            Beginner-friendly hackathons, workshops, and competitions. Sample/demo entries are clearly labeled.
          </p>
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
        >
          <option value="all">All Categories</option>
          <option value="hackathon">Hackathons</option>
          <option value="competition">Competitions</option>
          <option value="workshop">Workshops</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {items.length === 0 ? (
        <Card>
          <EmptyState
            title="No opportunities found"
            description="Try another category filter or check back when live opportunity sources are connected."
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
                  <h2 className="text-base font-semibold text-[#111827] mt-1">
                    {opp.title}
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Organizer: {opp.organizer} · {opp.location_mode}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={opp.is_saved ? 'secondary' : 'primary'}
                  onClick={() => void toggleSave(opp)}
                >
                  {opp.is_saved ? 'Saved' : 'Save'}
                </Button>
              </div>
              <p className="text-sm text-[#4B5563]">{opp.description}</p>
              <p className="text-xs text-[#4B5563]">
                <strong>Eligibility:</strong> {opp.eligibility_criteria}
              </p>
              <a
                href={opp.official_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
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
