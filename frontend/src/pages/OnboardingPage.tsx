import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ErrorBanner } from '../components/ui/ErrorBanner';

const EDUCATION_OPTIONS = [
  'B.Tech',
  'B.E.',
  'B.Sc',
  'BCA',
  'BBA',
  'B.Com',
  'M.Tech',
  'M.Sc',
  'MCA',
  'Diploma',
  'High School',
];

const BRANCH_OPTIONS = [
  'Computer Science Engineering',
  'Computer Science & AI',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Chemical Engineering',
  'Data Science',
  'Cybersecurity',
  'Commerce',
  'Arts & Humanities',
];

const INTEREST_OPTIONS = [
  'Software Development',
  'Data Science & AI',
  'Cybersecurity',
  'Web Development',
  'Mobile App Development',
  'Cloud & DevOps',
  'Still Exploring',
];

const SKILL_OPTIONS = ['C', 'C++', 'Python', 'Java', 'JavaScript', 'SQL', 'HTML/CSS', 'Git'];

export function OnboardingPage() {
  const { profile, saveProfile } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [educationLevel, setEducationLevel] = useState(profile?.education_level ?? '');
  const [academicYear, setAcademicYear] = useState(profile?.academic_year ?? '');
  const [branch, setBranch] = useState(profile?.branch ?? '');
  const [careerInterests, setCareerInterests] = useState<string[]>(
    profile?.career_interests ?? []
  );
  const [knownSkills, setKnownSkills] = useState<string[]>(profile?.known_skills ?? []);
  const [skillLevel, setSkillLevel] = useState(profile?.skill_level ?? '');
  const [hasProjects, setHasProjects] = useState<boolean | null>(
    profile?.has_projects ?? null
  );
  const [hasHackathonExp, setHasHackathonExp] = useState<boolean | null>(
    profile?.has_hackathon_exp ?? null
  );
  const [weeklyHours, setWeeklyHours] = useState(
    profile?.weekly_hours !== null && profile?.weekly_hours !== undefined
      ? String(profile.weekly_hours)
      : ''
  );
  const [biggestDifficulty, setBiggestDifficulty] = useState(
    profile?.biggest_difficulty ?? ''
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalSteps = 10;

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const validateCurrentStep = (): boolean => {
    setError(null);
    if (step === 0 && !educationLevel.trim()) {
      setError('Please enter or select your education level.');
      return false;
    }
    if (step === 5 && !skillLevel.trim()) {
      setError('Please select your current skill level.');
      return false;
    }
    if (step === 8 && weeklyHours.trim() !== '') {
      const n = Number(weeklyHours);
      if (Number.isNaN(n) || n < 0 || n > 168) {
        setError('Weekly hours must be between 0 and 168.');
        return false;
      }
    }
    return true;
  };

  const buildPayload = (completed: boolean) => ({
    education_level: educationLevel.trim() || null,
    academic_year: academicYear.trim() || null,
    branch: branch.trim() || null,
    career_interests: careerInterests,
    known_skills: knownSkills,
    skill_level: skillLevel.trim() || null,
    has_projects: hasProjects,
    has_hackathon_exp: hasHackathonExp,
    weekly_hours: weeklyHours.trim() === '' ? null : Number(weeklyHours),
    biggest_difficulty: biggestDifficulty.trim() || null,
    onboarding_completed: completed,
  });

  const handleNext = async () => {
    if (!validateCurrentStep()) return;
    setSaving(true);
    try {
      await saveProfile(buildPayload(false));
      setStep((s) => Math.min(totalSteps - 1, s + 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save progress.');
    } finally {
      setSaving(false);
    }
  };

  const handleFinish = async () => {
    if (!validateCurrentStep()) return;
    setSaving(true);
    try {
      await saveProfile(buildPayload(true));
      navigate('/discover');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete onboarding.');
    } finally {
      setSaving(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < totalSteps - 1) {
      void handleNext();
    } else {
      void handleFinish();
    }
  };

  const filteredEdu = EDUCATION_OPTIONS.filter((o) =>
    o.toLowerCase().includes(educationLevel.trim().toLowerCase())
  );
  const filteredBranch = BRANCH_OPTIONS.filter((o) =>
    o.toLowerCase().includes(branch.trim().toLowerCase())
  );

  return (
    <div className="max-w-xl mx-auto py-4 space-y-6">
      <div>
        <div className="flex items-center justify-between text-xs font-medium text-[#4B5563] mb-2">
          <span>
            Question {step + 1} of {totalSteps}
          </span>
          <span>{Math.round(((step + 1) / totalSteps) * 100)}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
          <div
            className="h-full bg-[#0F766E] transition-all duration-300"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleFormSubmit} className="space-y-6">
          {step === 0 && (
            <div className="space-y-3">
              <Input
                label="1. Current Education Level (Required)"
                placeholder="Type to search (e.g. B.Tech, B.Sc, BCA)..."
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                autoFocus
              />
              <div className="flex flex-wrap gap-1.5">
                {filteredEdu.slice(0, 6).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setEducationLevel(opt)}
                    className={`px-2.5 py-1 rounded-md text-xs border cursor-pointer transition-colors ${
                      educationLevel === opt
                        ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                        : 'bg-[#FAF9F6] border-[#E5E7EB] text-[#4B5563] hover:bg-white'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <Input
              label="2. Academic Year or Graduation Year (Optional)"
              placeholder="e.g. 1st Year or 2028"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              autoFocus
            />
          )}

          {step === 2 && (
            <div className="space-y-3">
              <Input
                label="3. Branch / Stream (Optional)"
                placeholder="Type to filter (e.g. C for Computer Science)..."
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                autoFocus
              />
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                {filteredBranch.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setBranch(opt)}
                    className={`px-2.5 py-1 rounded-md text-xs border cursor-pointer transition-colors ${
                      branch === opt
                        ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                        : 'bg-[#FAF9F6] border-[#E5E7EB] text-[#4B5563] hover:bg-white'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-[#111827]">
                4. Which career fields interest you? (Optional)
              </label>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((item) => {
                  const active = careerInterests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(careerInterests, setCareerInterests, item)}
                      className={`px-3 py-1.5 rounded-lg text-sm border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                          : 'bg-white border-[#E5E7EB] text-[#4B5563] hover:bg-[#FAF9F6]'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-[#111827]">
                5. Known languages & technical skills (Optional)
              </label>
              <div className="flex flex-wrap gap-2">
                {SKILL_OPTIONS.map((skill) => {
                  const active = knownSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleItem(knownSkills, setKnownSkills, skill)}
                      className={`px-3 py-1.5 rounded-lg text-sm border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                          : 'bg-white border-[#E5E7EB] text-[#4B5563] hover:bg-[#FAF9F6]'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-[#111827]">
                6. Current Skill Level (Required)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSkillLevel(lvl)}
                    className={`p-3 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
                      skillLevel === lvl
                        ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E]'
                        : 'bg-white border-[#E5E7EB] text-[#111827] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-[#111827]">
                7. Completed any projects? (Optional)
              </label>
              <div className="flex gap-3">
                {[
                  { label: 'Yes', val: true },
                  { label: 'No', val: false },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setHasProjects(opt.val)}
                    className={`px-5 py-2 rounded-lg border text-sm font-medium cursor-pointer ${
                      hasProjects === opt.val
                        ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E]'
                        : 'bg-white border-[#E5E7EB] text-[#111827]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-[#111827]">
                8. Participated in hackathons or competitions? (Optional)
              </label>
              <div className="flex gap-3">
                {[
                  { label: 'Yes', val: true },
                  { label: 'No', val: false },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setHasHackathonExp(opt.val)}
                    className={`px-5 py-2 rounded-lg border text-sm font-medium cursor-pointer ${
                      hasHackathonExp === opt.val
                        ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E]'
                        : 'bg-white border-[#E5E7EB] text-[#111827]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 8 && (
            <Input
              label="9. Weekly available hours (Optional)"
              type="number"
              min={0}
              max={168}
              placeholder="e.g. 7"
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
              autoFocus
            />
          )}

          {step === 9 && (
            <Input
              label="10. Biggest career challenge right now (Optional)"
              placeholder="e.g. Not sure what to learn first"
              value={biggestDifficulty}
              onChange={(e) => setBiggestDifficulty(e.target.value)}
              autoFocus
            />
          )}

          <div className="flex items-center justify-between pt-4 border-t border-[#E5E7EB]">
            <Button
              type="button"
              variant="secondary"
              disabled={step === 0 || saving}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Button>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs text-[#9CA3AF]">
                Press Enter ↵
              </span>
              {step < totalSteps - 1 ? (
                <Button type="submit" disabled={saving}>
                  <span>{saving ? 'Saving...' : 'Next'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" disabled={saving}>
                  <Check className="h-4 w-4" />
                  <span>{saving ? 'Submitting...' : 'Finish'}</span>
                </Button>
              )}
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}
