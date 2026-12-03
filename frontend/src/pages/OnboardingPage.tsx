import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Pencil } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { ErrorBanner } from '../components/ui/ErrorBanner';

const EDUCATION_OPTIONS = [
  'School (Class 9-10)',
  'Intermediate (Class 11-12)',
  'Diploma',
  'B.Tech / B.E.',
  'B.Sc / BCA / B.Com / BBA',
  'Postgraduate (M.Tech / M.Sc / MCA)',
  'Other',
];

const BRANCH_OPTIONS = [
  'Computer Science Engineering',
  'Computer Science & AI',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Data Science',
  'Cybersecurity',
  'Commerce / Finance',
  'Design / Arts',
  'Other',
];

const EXISTING_SKILL_OPTIONS = [
  'C',
  'Python',
  'Java',
  'HTML & CSS',
  'JavaScript',
  'SQL',
  'Git',
  'Communication',
  'Design',
  'Problem-Solving',
];

const DEVELOP_SKILL_OPTIONS = [
  'Python',
  'JavaScript / TypeScript',
  'React / Web Dev',
  'SQL & Databases',
  'Data Structures',
  'Machine Learning',
  'Cybersecurity Basics',
  'Cloud & DevOps',
  'UI/UX Design',
  'Public Speaking',
];

const INTEREST_OPTIONS = [
  'Software Development',
  'Artificial Intelligence',
  'Data Science',
  'Cybersecurity',
  'Cloud Computing',
  'UI/UX Design',
  'Product Management',
  'Business & Entrepreneurship',
  'Research',
  'Other',
];

export function OnboardingPage() {
  const { student, profile, saveProfile } = useAuth();
  const navigate = useNavigate();

  // 11 steps (0..10) + Review screen (step === 11)
  const [step, setStep] = useState(0);
  const [name, setName] = useState(
    student?.display_name && student.display_name !== 'Student' ? student.display_name : ''
  );
  const [college, setCollege] = useState('');
  const [educationLevel, setEducationLevel] = useState(profile?.education_level ?? '');
  const [branch, setBranch] = useState(profile?.branch ?? '');
  const [academicYear, setAcademicYear] = useState(profile?.academic_year ?? '');
  const [gradYear, setGradYear] = useState('');
  const [knownSkills, setKnownSkills] = useState<string[]>(profile?.known_skills ?? []);
  const [customKnown, setCustomKnown] = useState('');
  const [skillsToDevelop, setSkillsToDevelop] = useState<string[]>([]);
  const [customDevelop, setCustomDevelop] = useState('');
  const [careerInterests, setCareerInterests] = useState<string[]>(
    profile?.career_interests ?? []
  );
  const [aspiration, setAspiration] = useState('Still exploring');
  const [customAspiration, setCustomAspiration] = useState('');
  const [weeklyHours, setWeeklyHours] = useState(
    profile?.weekly_hours !== null && profile?.weekly_hours !== undefined
      ? String(profile.weekly_hours)
      : '7'
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalQuestions = 11;

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const addCustomSkill = (
    value: string,
    setValue: (v: string) => void,
    list: string[],
    setList: (v: string[]) => void
  ) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (!list.includes(trimmed)) setList([...list, trimmed]);
    setValue('');
  };

  const getYearOptions = () => {
    if (educationLevel.includes('School')) return ['Class 9', 'Class 10'];
    if (educationLevel.includes('Intermediate')) return ['Class 11', 'Class 12'];
    if (educationLevel.includes('Postgraduate')) return ['1st Year', '2nd Year'];
    return ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Other'];
  };

  const validateStep = (): boolean => {
    setError(null);
    if (step === 0 && !name.trim()) {
      setError('Please enter your name.');
      return false;
    }
    if (step === 2 && !educationLevel.trim()) {
      setError('Please select your education level.');
      return false;
    }
    if (step === 5 && gradYear.trim()) {
      const y = Number(gradYear);
      const currentYear = new Date().getFullYear();
      if (Number.isNaN(y) || y < currentYear || y > currentYear + 8) {
        setError(`Graduation year should be between ${currentYear} and ${currentYear + 8}.`);
        return false;
      }
    }
    if (step === 10) {
      const h = Number(weeklyHours);
      if (!weeklyHours.trim() || Number.isNaN(h) || h < 1 || h > 168) {
        setError('Please enter weekly hours between 1 and 168.');
        return false;
      }
    }
    return true;
  };

  const buildPayload = (completed: boolean) => {
    const combinedYear = [academicYear.trim(), gradYear.trim() ? `Grad ${gradYear.trim()}` : '']
      .filter(Boolean)
      .join(' · ');

    const aspirationText =
      aspiration === 'Specific role' && customAspiration.trim()
        ? customAspiration.trim()
        : aspiration;

    const contextSummary = [
      aspirationText ? `Aspiration: ${aspirationText}` : '',
      college.trim() ? `Institution: ${college.trim()}` : '',
      skillsToDevelop.length ? `Target skills: ${skillsToDevelop.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    return {
      display_name: name.trim() || 'Student',
      education_level: educationLevel.trim() || null,
      academic_year: combinedYear || null,
      branch: branch.trim() || null,
      career_interests: careerInterests,
      known_skills: knownSkills,
      skill_level: knownSkills.length >= 4 ? 'Intermediate' : 'Beginner',
      weekly_hours: weeklyHours.trim() ? Number(weeklyHours) : null,
      biggest_difficulty: contextSummary || null,
      onboarding_completed: completed,
    };
  };

  const handleNext = async () => {
    if (!validateStep()) return;
    setSaving(true);
    try {
      await saveProfile(buildPayload(false));
      setStep((s) => Math.min(totalQuestions, s + 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save progress.');
    } finally {
      setSaving(false);
    }
  };

  const handleBuildRoadmap = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveProfile(buildPayload(true));
      navigate('/discover');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save onboarding.');
    } finally {
      setSaving(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < totalQuestions) {
      void handleNext();
    }
  };

  const filteredBranch = BRANCH_OPTIONS.filter((b) =>
    b.toLowerCase().includes(branch.trim().toLowerCase())
  );

  const progressPct =
    step >= totalQuestions ? 100 : Math.round(((step + 1) / totalQuestions) * 100);

  return (
    <div className="max-w-2xl mx-auto py-4 space-y-6">
      <div>
        <div className="flex items-center justify-between text-xs font-medium text-[#4B5563] mb-2">
          <span>
            {step < totalQuestions
              ? `Step ${step + 1} of ${totalQuestions}`
              : 'Final Review'}
          </span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
          <div
            className="h-full bg-[#0F766E] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {step < totalQuestions ? (
        <Card className="p-6 sm:p-8">
          <form onSubmit={handleFormSubmit} className="space-y-6">
            {step === 0 && (
              <Input
                label="1. What should we call you? (Required)"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            )}

            {step === 1 && (
              <Input
                label="2. Where are you studying? (Optional)"
                placeholder="Enter your school, college, or university name"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                autoFocus
              />
            )}

            {step === 2 && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-[#111827]">
                  3. What are you currently studying? (Required)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {EDUCATION_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setEducationLevel(opt)}
                      className={`p-3 rounded-lg border text-left text-sm cursor-pointer transition-colors ${
                        educationLevel === opt
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                          : 'bg-white border-[#E5E7EB] text-[#111827] hover:bg-[#FAF9F6]'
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
                <Input
                  label="4. What is your branch or specialization? (Optional)"
                  placeholder="Type to search (e.g. Computer Science)..."
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  autoFocus
                />
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                  {filteredBranch.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setBranch(opt)}
                      className={`px-2.5 py-1 rounded-md text-xs border cursor-pointer ${
                        branch === opt
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                          : 'bg-[#FAF9F6] border-[#E5E7EB] text-[#4B5563]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-[#111827]">
                  5. Which year are you currently in? (Optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {getYearOptions().map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setAcademicYear(yr)}
                      className={`px-4 py-2 rounded-lg border text-sm cursor-pointer ${
                        academicYear === yr
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                          : 'bg-white border-[#E5E7EB] text-[#111827]'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-3">
                <Input
                  label="6. When do you expect to graduate? (Optional)"
                  type="number"
                  placeholder="e.g. 2028"
                  value={gradYear}
                  onChange={(e) => setGradYear(e.target.value)}
                  autoFocus
                />
                <div className="flex flex-wrap gap-2">
                  {[2026, 2027, 2028, 2029, 2030].map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setGradYear(String(y))}
                      className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        gradYear === String(y)
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                          : 'bg-[#FAF9F6] border-[#E5E7EB] text-[#4B5563]'
                      }`}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="space-y-4">
                <label className="block text-sm font-medium text-[#111827]">
                  7. What do you already know? (Optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {EXISTING_SKILL_OPTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleItem(knownSkills, setKnownSkills, s)}
                      className={`px-3 py-1.5 rounded-lg border text-sm cursor-pointer ${
                        knownSkills.includes(s)
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                          : 'bg-white border-[#E5E7EB] text-[#4B5563]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add custom skill..."
                    value={customKnown}
                    onChange={(e) => setCustomKnown(e.target.value)}
                    className="flex-1 rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-sm"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      addCustomSkill(customKnown, setCustomKnown, knownSkills, setKnownSkills)
                    }
                  >
                    Add
                  </Button>
                </div>
              </div>
            )}

            {step === 7 && (
              <div className="space-y-4">
                <label className="block text-sm font-medium text-[#111827]">
                  8. What would you like to learn? (Optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {DEVELOP_SKILL_OPTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleItem(skillsToDevelop, setSkillsToDevelop, s)}
                      className={`px-3 py-1.5 rounded-lg border text-sm cursor-pointer ${
                        skillsToDevelop.includes(s)
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                          : 'bg-white border-[#E5E7EB] text-[#4B5563]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add custom skill to learn..."
                    value={customDevelop}
                    onChange={(e) => setCustomDevelop(e.target.value)}
                    className="flex-1 rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-sm"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      addCustomSkill(
                        customDevelop,
                        setCustomDevelop,
                        skillsToDevelop,
                        setSkillsToDevelop
                      )
                    }
                  >
                    Add
                  </Button>
                </div>
              </div>
            )}

            {step === 8 && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-[#111827]">
                  9. Which areas interest you? (Optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(careerInterests, setCareerInterests, item)}
                      className={`px-3 py-1.5 rounded-lg border text-sm cursor-pointer ${
                        careerInterests.includes(item)
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                          : 'bg-white border-[#E5E7EB] text-[#4B5563]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 9 && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-[#111827]">
                  10. Is there a particular role or career you are aiming for?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {['Specific role', 'Broad interest area', 'Still exploring'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAspiration(opt)}
                      className={`p-3 rounded-lg border text-sm font-medium cursor-pointer ${
                        aspiration === opt
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E]'
                          : 'bg-white border-[#E5E7EB] text-[#111827]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {aspiration === 'Specific role' && (
                  <Input
                    label="Target role"
                    placeholder="e.g. Backend Developer, Data Analyst"
                    value={customAspiration}
                    onChange={(e) => setCustomAspiration(e.target.value)}
                  />
                )}
              </div>
            )}

            {step === 10 && (
              <div className="space-y-3">
                <Input
                  label="11. How many hours can you realistically dedicate each week? (Required)"
                  type="number"
                  min={1}
                  max={168}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(e.target.value)}
                  autoFocus
                />
                <div className="flex flex-wrap gap-2">
                  {[4, 7, 10, 15].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setWeeklyHours(String(h))}
                      className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        weeklyHours === String(h)
                          ? 'bg-[#CCFBF1] border-[#0F766E] text-[#0F766E] font-medium'
                          : 'bg-[#FAF9F6] border-[#E5E7EB] text-[#4B5563]'
                      }`}
                    >
                      {h} hrs / week
                    </button>
                  ))}
                </div>
              </div>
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
                <Button type="submit" disabled={saving}>
                  <span>{saving ? 'Saving...' : step === 10 ? 'Review Answers' : 'Next'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </form>
        </Card>
      ) : (
        /* Final Onboarding Review Screen */
        <Card className="p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-xl font-bold text-[#111827]">Review Your Profile</h1>
            <p className="text-sm text-[#4B5563] mt-1">
              Confirm your details before NextStep generates your personalized career
              directions.
            </p>
          </div>

          <div className="divide-y divide-[#E5E7EB] text-sm">
            {[
              { label: 'Name', val: name, targetStep: 0 },
              { label: 'Institution', val: college || 'Skipped', targetStep: 1 },
              {
                label: 'Education',
                val: [educationLevel, branch, academicYear, gradYear ? `Grad ${gradYear}` : '']
                  .filter(Boolean)
                  .join(' · '),
                targetStep: 2,
              },
              {
                label: 'Existing Skills',
                val: knownSkills.length ? knownSkills.join(', ') : 'None selected',
                targetStep: 6,
              },
              {
                label: 'Skills to Develop',
                val: skillsToDevelop.length ? skillsToDevelop.join(', ') : 'None selected',
                targetStep: 7,
              },
              {
                label: 'Career Interests',
                val: careerInterests.length ? careerInterests.join(', ') : 'Exploring',
                targetStep: 8,
              },
              { label: 'Weekly Availability', val: `${weeklyHours} hrs/week`, targetStep: 10 },
            ].map((row) => (
              <div key={row.label} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-[#6B7280] block">{row.label}</span>
                  <span className="font-medium text-[#111827]">{row.val}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(row.targetStep)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline cursor-pointer shrink-0"
                >
                  <Pencil className="h-3 w-3" />
                  <span>Edit</span>
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E5E7EB]">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setStep(10)}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Button>
            <Button
              type="button"
              size="lg"
              disabled={saving}
              onClick={() => void handleBuildRoadmap()}
            >
              <Check className="h-4 w-4" />
              <span>{saving ? 'Building...' : 'Build My Career Roadmap'}</span>
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
