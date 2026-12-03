import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, CheckCircle2, Circle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSkillPassport, type SkillPassport } from '../api/skillproof';
import { getStudentProjects, type StudentProject } from '../api/projects';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';

export function ProfessionalIdentityPage() {
  const { student, profile } = useAuth();
  const [passport, setPassport] = useState<SkillPassport | null>(null);
  const [projects, setProjects] = useState<StudentProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getSkillPassport().catch(() => null),
      getStudentProjects().catch(() => []),
    ]).then(([sp, pr]) => {
      setPassport(sp);
      setProjects(pr);
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingState label="Loading your professional identity..." />;

  const projectsWithGithub = projects.filter((p) => Boolean(p.github_url));
  const demonstratedSkills =
    passport?.skills.filter((s) => s.stage === 'demonstrated') ?? [];

  const checklist = [
    {
      label: 'Profile & academic background recorded',
      done: Boolean(profile?.education_level),
    },
    {
      label: 'At least 1 project with a saved GitHub repository URL',
      done: projectsWithGithub.length > 0,
    },
    {
      label: 'At least 1 skill at Demonstrated stage in SkillProof',
      done: demonstratedSkills.length > 0,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Professional Identity</h1>
        <p className="text-sm text-[#4B5563] mt-1">
          Organize your real skills, GitHub repositories, and portfolio presentation
          based on verified work.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-[#111827]">
            Profile & LinkedIn Readiness Checklist
          </h2>
          <div className="space-y-2.5">
            {checklist.map((item) => (
              <div key={item.label} className="flex items-center gap-2.5 text-sm">
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 text-[#0F766E] shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-[#9CA3AF] shrink-0" />
                )}
                <span className={item.done ? 'text-[#111827]' : 'text-[#4B5563]'}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-[#E5E7EB] text-xs text-[#4B5563] space-y-1">
            <p className="font-semibold text-[#111827]">LinkedIn & GitHub Tips:</p>
            <p>• Pin your completed repositories with clear READMEs and screenshots.</p>
            <p>• List only skills you can back up with a project or practical exercise.</p>
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-[#111827]">
            Real-Data Bio Summary
          </h2>
          <p className="text-xs text-[#6B7280]">
            Generated strictly from your saved profile, skills, and projects:
          </p>
          <div className="rounded-lg bg-[#FAF9F6] border border-[#E5E7EB] p-4 text-sm text-[#111827] leading-relaxed">
            {student?.display_name ?? 'Student'} —{' '}
            {profile?.education_level ?? 'Student'}
            {profile?.branch ? ` in ${profile.branch}` : ''}.{' '}
            {profile?.known_skills.length
              ? `Familiar with ${profile.known_skills.join(', ')}. `
              : ''}
            {projectsWithGithub.length > 0
              ? `Built ${projectsWithGithub.map((p) => p.title).join(', ')}.`
              : 'Currently building foundational projects in NextStep.'}
          </div>
        </Card>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#111827]">
            GitHub & Project Showcase
          </h2>
          <Link to="/projects" className="text-xs font-medium text-[#0F766E] hover:underline">
            Manage Projects →
          </Link>
        </div>
        {projectsWithGithub.length === 0 ? (
          <p className="text-sm text-[#4B5563]">
            No GitHub repository URLs saved yet. Add a project and save its GitHub URL in My
            Projects.
          </p>
        ) : (
          <div className="space-y-2">
            {projectsWithGithub.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between border border-[#E5E7EB] rounded-lg px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-[#111827]">{p.title}</span>
                  <Badge variant="teal">{p.status}</Badge>
                </div>
                {p.github_url && (
                  <a
                    href={p.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#0F766E] hover:underline"
                  >
                    <span>GitHub</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
