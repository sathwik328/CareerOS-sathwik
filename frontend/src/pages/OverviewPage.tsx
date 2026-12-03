import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';

export function OverviewPage() {
  const { student, profile } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">
            Welcome back, {student?.display_name ?? 'Student'}
          </h1>
          <p className="text-sm text-[#4B5563] mt-1">
            {profile?.education_level
              ? `${profile.education_level}${profile.branch ? ` · ${profile.branch}` : ''}${
                  profile.academic_year ? ` · ${profile.academic_year}` : ''
                }`
              : 'Complete your onboarding to personalize your career workspace.'}
          </p>
        </div>
        <Badge variant={profile?.onboarding_completed ? 'teal' : 'amber'}>
          {profile?.onboarding_completed ? 'Onboarding Complete' : 'Onboarding Pending'}
        </Badge>
      </div>

      {/* Primary Action: What should I do next? */}
      <Card className="border-[#0F766E]/30 bg-[#CCFBF1]/20">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
              What should I do next?
            </p>
            {profile?.onboarding_completed ? (
              <>
                <h2 className="text-lg font-semibold text-[#111827] mt-1">
                  Explore your personalized career directions
                </h2>
                <p className="text-sm text-[#4B5563] mt-1">
                  Your profile is saved. Visit Discover to compare career paths and try
                  practical experiments in the Career Experiment Lab.
                </p>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-[#111827] mt-1">
                  Complete your 10-question onboarding
                </h2>
                <p className="text-sm text-[#4B5563] mt-1">
                  CareerOS never recommends next steps without understanding your
                  background, skills, and weekly availability.
                </p>
              </>
            )}
          </div>
          <Link to={profile?.onboarding_completed ? '/discover' : '/onboarding'}>
            <Button>
              <span>
                {profile?.onboarding_completed ? 'Go to Discover' : 'Start Onboarding'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </Card>

      {/* Honest Empty States for Future / Unpopulated Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card>
          <h3 className="text-sm font-semibold text-[#111827] mb-3">
            Current Career Goal
          </h3>
          <EmptyState
            title="No career goal confirmed yet"
            description="Explore career directions and complete experiments in Discover before confirming a primary goal."
            action={
              <Link to="/discover">
                <Button variant="secondary" size="sm">
                  Explore Directions
                </Button>
              </Link>
            }
          />
        </Card>

        <Card>
          <h3 className="text-sm font-semibold text-[#111827] mb-3">
            Roadmap Preview
          </h3>
          <EmptyState
            title="Roadmap not generated"
            description="Your personalized roadmap will be generated once you confirm a career goal (Phase 3)."
          />
        </Card>

        <Card>
          <h3 className="text-sm font-semibold text-[#111827] mb-3">
            Learning Progress
          </h3>
          <EmptyState
            title="No learning tasks yet"
            description="Skill-gap analysis and learning tasks will appear here after roadmap generation (Phase 3)."
          />
        </Card>

        <Card>
          <h3 className="text-sm font-semibold text-[#111827] mb-3">
            Active Project & Weekly Plan
          </h3>
          <EmptyState
            title="No active project or weekly plan"
            description="Skill-matched projects (Phase 4) and adaptive weekly plans (Phase 5) will appear here."
          />
        </Card>
      </div>
    </div>
  );
}
