import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDiscoverySuggestions, type ConfirmedGoal } from '../api/discover';
import { getCurrentRoadmap, type RoadmapResponse } from '../api/roadmap';
import { getLearningTasks, type LearningTask } from '../api/learning';
import { getStudentProjects, type StudentProject } from '../api/projects';
import { getWeeklyPlan, type WeeklyPlanResponse } from '../api/agent';
import { getSkillPassport, type SkillPassport } from '../api/skillproof';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';

interface JourneyStage {
  id: string;
  title: string;
  description: string;
  status: 'completed' | 'in_progress' | 'upcoming';
  detail: string;
  to: string;
  cta: string;
}

export function OverviewPage() {
  const { student, profile } = useAuth();
  const [goal, setGoal] = useState<ConfirmedGoal | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapResponse | null>(null);
  const [tasks, setTasks] = useState<LearningTask[]>([]);
  const [projects, setProjects] = useState<StudentProject[]>([]);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlanResponse | null>(null);
  const [passport, setPassport] = useState<SkillPassport | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedStageId, setSelectedStageId] = useState<string>('exploration');

  useEffect(() => {
    let active = true;
    async function loadSummary() {
      try {
        const [sug, rm, lt, pr, wp, sp] = await Promise.all([
          getDiscoverySuggestions().catch(() => null),
          getCurrentRoadmap().catch(() => null),
          getLearningTasks().catch(() => []),
          getStudentProjects().catch(() => []),
          getWeeklyPlan().catch(() => null),
          getSkillPassport().catch(() => null),
        ]);
        if (!active) return;
        setGoal(sug?.confirmed_goal ?? null);
        setRoadmap(rm);
        setTasks(lt);
        setProjects(pr);
        setWeeklyPlan(wp);
        setPassport(sp);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadSummary();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingState label="Loading your career journey..." />;

  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const completedProjects = projects.filter((p) => p.status === 'completed').length;
  const demonstratedSkills =
    passport?.skills.filter((s) => s.stage === 'demonstrated').length ?? 0;
  const isFirstYearOrSchool =
    profile?.academic_year?.includes('1st') ||
    profile?.education_level?.includes('School');

  // Determine real next best action
  const nextAction = !profile?.onboarding_completed
    ? {
        title: 'Complete your onboarding profile',
        reason: 'NextStep needs your education, skills, and weekly hours before guiding you.',
        to: '/onboarding',
        cta: 'Complete Onboarding',
      }
    : !goal
    ? {
        title: 'Explore directions & confirm a primary goal',
        reason: 'Compare suggested paths and run a quick Career Experiment before committing.',
        to: '/discover',
        cta: 'Open Discover',
      }
    : !roadmap
    ? {
        title: `Generate your ${goal.title} roadmap`,
        reason: 'Turn your confirmed career goal into short, medium, and long-term milestones.',
        to: '/roadmap',
        cta: 'Generate Roadmap',
      }
    : tasks.length === 0
    ? {
        title: 'Generate your skill-gap learning tasks',
        reason: 'Identify missing skills and get actionable tasks sized to your weekly hours.',
        to: '/learn',
        cta: 'Open Learn & Upskill',
      }
    : completedTasks < tasks.length
    ? {
        title: `Continue learning: ${tasks.find((t) => t.status !== 'completed')?.title}`,
        reason: `${completedTasks} of ${tasks.length} learning tasks completed.`,
        to: '/learn',
        cta: 'Continue Learning',
      }
    : projects.length === 0
    ? {
        title: 'Start your first skill-matched project',
        reason: 'Turn your learned skills into demonstrable GitHub evidence.',
        to: '/projects',
        cta: 'Browse Projects',
      }
    : {
        title: 'Review your weekly plan & SkillProof evidence',
        reason: 'Keep building momentum and recording demonstrated skills.',
        to: '/agent',
        cta: 'Open Career Agent',
      };

  const stages: JourneyStage[] = [
    {
      id: 'start',
      title: '1. Starting Point',
      description: profile?.education_level ?? 'Profile setup',
      status: profile?.onboarding_completed ? 'completed' : 'in_progress',
      detail: profile?.onboarding_completed
        ? `Recorded ${profile.known_skills.length} known skill(s) and ${
            profile.weekly_hours ?? 0
          } hrs/week availability.`
        : 'Complete onboarding so NextStep understands your background.',
      to: '/profile',
      cta: 'View Profile',
    },
    {
      id: 'exploration',
      title: '2. Career Exploration',
      description: goal ? `Goal: ${goal.title}` : 'Discover & Experiment Lab',
      status: goal ? 'completed' : profile?.onboarding_completed ? 'in_progress' : 'upcoming',
      detail: goal
        ? `Confirmed primary direction: ${goal.title}.`
        : 'Compare career paths and complete a hands-on experiment in Discover.',
      to: '/discover',
      cta: 'Open Discover',
    },
    {
      id: 'foundations',
      title: '3. Foundational Roadmap',
      description: roadmap ? `${roadmap.milestones.length} milestones` : 'Plan milestones',
      status: roadmap ? 'completed' : goal ? 'in_progress' : 'upcoming',
      detail: roadmap
        ? `Active roadmap for ${roadmap.roadmap.career_goal_title}.`
        : 'Generate short, medium, and long-term milestones.',
      to: '/roadmap',
      cta: 'Open Roadmap',
    },
    {
      id: 'learning',
      title: '4. Skill Development',
      description: tasks.length ? `${completedTasks}/${tasks.length} tasks done` : 'Learn & Upskill',
      status:
        tasks.length > 0 && completedTasks === tasks.length
          ? 'completed'
          : tasks.length > 0
          ? 'in_progress'
          : 'upcoming',
      detail: tasks.length
        ? `${completedTasks} of ${tasks.length} learning tasks completed.`
        : 'Run skill-gap analysis and generate targeted learning tasks.',
      to: '/learn',
      cta: 'Open Learn',
    },
    {
      id: 'projects',
      title: '5. Practical Projects',
      description: projects.length ? `${completedProjects}/${projects.length} completed` : 'Build & Showcase',
      status:
        completedProjects > 0 ? 'completed' : projects.length > 0 ? 'in_progress' : 'upcoming',
      detail: projects.length
        ? `Tracking ${projects.length} project(s) with GitHub showcase.`
        : 'Add a skill-matched project to build real-world proof.',
      to: '/projects',
      cta: 'Open Projects',
    },
    {
      id: 'identity',
      title: '6. Professional Identity',
      description: `${demonstratedSkills} demonstrated skill(s)`,
      status: demonstratedSkills > 0 ? 'in_progress' : 'upcoming',
      detail: 'Organize your SkillProof passport, GitHub profile, and portfolio links.',
      to: '/identity',
      cta: 'Open Identity',
    },
    {
      id: 'opportunities',
      title: '7. Opportunities & Readiness',
      description: isFirstYearOrSchool
        ? 'Focus on beginner buildathons & workshops'
        : 'Hackathons, internships & interview prep',
      status: 'upcoming',
      detail: isFirstYearOrSchool
        ? 'As an early-stage student, prioritize beginner hackathons and workshops before job applications.'
        : 'Evaluate readiness, prepare for interviews, and track opportunities.',
      to: '/internships',
      cta: 'Check Readiness',
    },
  ];

  const selectedStage = stages.find((s) => s.id === selectedStageId) ?? stages[0];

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
              : 'Complete onboarding to personalize your career workspace.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {goal && <Badge variant="teal">{goal.title}</Badge>}
          <Badge variant={profile?.onboarding_completed ? 'teal' : 'amber'}>
            {profile?.onboarding_completed ? 'Profile Ready' : 'Onboarding Pending'}
          </Badge>
        </div>
      </div>

      {/* Primary Action: What should I do next? */}
      <Card className="border-[#0F766E]/30 bg-[#CCFBF1]/20">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
              What should I do next?
            </p>
            <h2 className="text-lg font-semibold text-[#111827] mt-1">
              {nextAction.title}
            </h2>
            <p className="text-sm text-[#4B5563] mt-1">{nextAction.reason}</p>
          </div>
          <Link to={nextAction.to} className="shrink-0">
            <Button>
              <span>{nextAction.cta}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </Card>

      {/* Visual Career Journey Timeline */}
      <Card className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">
              Your Career Journey
            </h2>
            <p className="text-xs text-[#4B5563]">
              Select any stage to view details and jump directly to that module.
            </p>
          </div>
          <span className="text-xs text-[#6B7280]">
            {stages.filter((s) => s.status === 'completed').length} / {stages.length} stages completed
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 relative pl-6 border-l-2 border-[#E5E7EB] space-y-3">
            {stages.map((st) => {
              const active = st.id === selectedStage.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedStageId(st.id)}
                  className={`relative w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0F766E] bg-[#CCFBF1]/20'
                      : 'border-[#E5E7EB] bg-white hover:bg-[#FAF9F6]'
                  }`}
                >
                  <span className="absolute -left-[33px] top-3.5 bg-[#FAF9F6] rounded-full">
                    {st.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
                    ) : st.status === 'in_progress' ? (
                      <Clock className="h-4 w-4 text-amber-600" />
                    ) : (
                      <Circle className="h-4 w-4 text-[#9CA3AF]" />
                    )}
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#111827]">
                      {st.title}
                    </span>
                    <Badge
                      variant={
                        st.status === 'completed'
                          ? 'teal'
                          : st.status === 'in_progress'
                          ? 'amber'
                          : 'neutral'
                      }
                    >
                      {st.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#4B5563] mt-0.5">{st.description}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-5 space-y-4 sticky top-6">
              <Badge
                variant={
                  selectedStage.status === 'completed'
                    ? 'teal'
                    : selectedStage.status === 'in_progress'
                    ? 'amber'
                    : 'neutral'
                }
              >
                {selectedStage.status.replace('_', ' ').toUpperCase()}
              </Badge>
              <div>
                <h3 className="text-base font-semibold text-[#111827]">
                  {selectedStage.title}
                </h3>
                <p className="text-sm text-[#4B5563] mt-1">{selectedStage.detail}</p>
              </div>
              <Link to={selectedStage.to} className="inline-block">
                <Button size="sm">
                  <span>{selectedStage.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* Concise Live Snapshot */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs font-medium text-[#4B5563]">Learning Tasks</p>
          <p className="text-lg font-bold text-[#111827] mt-1">
            {tasks.length ? `${completedTasks} / ${tasks.length} completed` : 'None generated'}
          </p>
          <Link to="/learn" className="text-xs text-[#0F766E] hover:underline mt-2 inline-block">
            Open Learn & Upskill →
          </Link>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4B5563]">Projects</p>
          <p className="text-lg font-bold text-[#111827] mt-1">
            {projects.length ? `${projects.length} in workspace` : 'No active project'}
          </p>
          <Link to="/projects" className="text-xs text-[#0F766E] hover:underline mt-2 inline-block">
            Open My Projects →
          </Link>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4B5563]">Weekly Plan</p>
          <p className="text-lg font-bold text-[#111827] mt-1">
            {weeklyPlan
              ? `${weeklyPlan.plan.total_planned_hours}h / ${weeklyPlan.plan.total_available_hours}h`
              : 'Not generated'}
          </p>
          <Link to="/agent" className="text-xs text-[#0F766E] hover:underline mt-2 inline-block">
            Open Career Agent →
          </Link>
        </Card>
      </div>
    </div>
  );
}
