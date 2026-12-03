import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDiscoverySuggestions, type ConfirmedGoal } from '../api/discover';
import { getStudentProjects, type StudentProject } from '../api/projects';
import { getSkillPassport, type SkillPassport } from '../api/skillproof';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState } from '../components/ui/LoadingState';

export function InternshipsPage() {
  const { profile } = useAuth();
  const [goal, setGoal] = useState<ConfirmedGoal | null>(null);
  const [projects, setProjects] = useState<StudentProject[]>([]);
  const [passport, setPassport] = useState<SkillPassport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getDiscoverySuggestions().catch(() => null),
      getStudentProjects().catch(() => []),
      getSkillPassport().catch(() => null),
    ]).then(([sug, pr, sp]) => {
      setGoal(sug?.confirmed_goal ?? null);
      setProjects(pr);
      setPassport(sp);
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingState label="Evaluating internship readiness..." />;

  const completedProjects = projects.filter((p) => p.status === 'completed').length;
  const demonstratedSkills =
    passport?.skills.filter((s) => s.stage === 'demonstrated').length ?? 0;

  const isReady = completedProjects >= 1 && demonstratedSkills >= 1 && Boolean(goal);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Internships & Jobs</h1>
        <p className="text-sm text-[#4B5563] mt-1">
          Transparent readiness assessment and interview preparation based on your actual
          progress.
        </p>
      </div>

      <Card className="border-[#0F766E]/30 bg-[#CCFBF1]/15 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#111827]">
            Internship Readiness Status
          </h2>
          <Badge variant={isReady ? 'teal' : 'amber'}>
            {isReady ? 'Foundation Ready' : 'Building Foundations'}
          </Badge>
        </div>
        <p className="text-sm text-[#4B5563]">
          {isReady
            ? `You have a confirmed goal (${goal?.title}), ${completedProjects} completed project(s), and ${demonstratedSkills} demonstrated skill(s).`
            : 'Before applying widely, aim to confirm a career goal, complete at least 1 project with a GitHub repo, and record 1+ Demonstrated skill in SkillProof.'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
          <div className="rounded-lg bg-white border border-[#E5E7EB] p-3">
            <span className="text-[#6B7280] block">Confirmed Goal</span>
            <span className="font-semibold text-[#111827]">
              {goal ? goal.title : 'Not set'}
            </span>
          </div>
          <div className="rounded-lg bg-white border border-[#E5E7EB] p-3">
            <span className="text-[#6B7280] block">Completed Projects</span>
            <span className="font-semibold text-[#111827]">{completedProjects}</span>
          </div>
          <div className="rounded-lg bg-white border border-[#E5E7EB] p-3">
            <span className="text-[#6B7280] block">Demonstrated Skills</span>
            <span className="font-semibold text-[#111827]">{demonstratedSkills}</span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-[#111827]">
            Role Skill Requirements
          </h2>
          {goal?.required_skills.length ? (
            <div className="flex flex-wrap gap-1.5">
              {goal.required_skills.map((s) => (
                <Badge key={s} variant="teal">
                  {s}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#4B5563]">
              Confirm a career goal in Discover to inspect required role skills.
            </p>
          )}
          <Link to="/learn" className="inline-block pt-1">
            <Button size="sm" variant="secondary">
              Review Skill Gaps
            </Button>
          </Link>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-[#111827]">
            Interview & Application Preparation
          </h2>
          <ul className="text-sm text-[#4B5563] space-y-1.5 list-disc pl-4">
            <li>Prepare a 2-minute walkthrough of your best project and its tradeoffs.</li>
            <li>Practice explaining core fundamentals for {goal?.title ?? 'your target field'}.</li>
            <li>
              {profile?.academic_year?.includes('1st')
                ? 'As a 1st-year student, focus on beginner hackathons and open-source workshops first.'
                : 'Keep an application tracker of roles you apply to and follow up after 1 week.'}
            </li>
          </ul>
          <p className="text-xs text-[#6B7280] pt-2 border-t border-[#E5E7EB]">
            Note: NextStep does not display fabricated job listings. Connect an external
            job board API when ready for live postings.
          </p>
        </Card>
      </div>
    </div>
  );
}
