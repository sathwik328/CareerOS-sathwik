import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, FileText, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { loadDemoPersona } from '../api/chapters';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ErrorBanner } from '../components/ui/ErrorBanner';

const CITY_SUGGESTIONS = [
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Mumbai',
  'Delhi',
  'Vijayawada',
  'Visakhapatnam',
  'Kolkata',
];

const RIASEC_STATEMENTS: Array<{ type: 'R' | 'I' | 'A' | 'S' | 'E' | 'C'; text: string; mapInterest: string }> = [
  { type: 'R', text: 'I enjoy building or fixing hardware, circuits, or physical tools.', mapInterest: 'Hardware & IoT' },
  { type: 'R', text: 'I prefer hands-on lab work over long theoretical lectures.', mapInterest: 'Engineering' },
  { type: 'I', text: 'I like solving math/logic puzzles and debugging tricky problems.', mapInterest: 'Software Development' },
  { type: 'I', text: 'I enjoy analyzing datasets to find hidden patterns.', mapInterest: 'Data & AI' },
  { type: 'A', text: 'I enjoy sketching interfaces, posters, or visual layouts.', mapInterest: 'UI/UX Design' },
  { type: 'A', text: 'I like expressing ideas through design, writing, or media.', mapInterest: 'Product & Design' },
  { type: 'S', text: 'I enjoy explaining concepts to classmates or mentoring others.', mapInterest: 'Teaching & EdTech' },
  { type: 'S', text: 'I care about helping people through healthcare or social impact.', mapInterest: 'Healthcare / Medicine' },
  { type: 'E', text: 'I like leading team projects or pitching startup ideas.', mapInterest: 'Product Management' },
  { type: 'E', text: 'I enjoy organizing hackathons, events, or student clubs.', mapInterest: 'Business & Startups' },
  { type: 'C', text: 'I like organizing information cleanly in spreadsheets or databases.', mapInterest: 'Data & SQL' },
  { type: 'C', text: 'I prefer clear checklists, rules, and structured workflows.', mapInterest: 'Cybersecurity & QA' },
];

const STAGE_GOALS: Record<string, string[]> = {
  'Class 10': ['Explore Science vs Design', 'Build study habits', 'Try coding basics'],
  Intermediate: ['Prepare for entrance exams', 'Pick a degree stream', 'Build 1 mini project'],
  Undergrad: ['Land a summer internship', 'Build 2 GitHub projects', 'Master DSA & SQL'],
  Graduate: ['Crack full-time SDE/Data role', 'Prepare system design & interviews', 'Ship portfolio'],
};

export function OnboardingPage() {
  const { student, profile, saveProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0); // 0..3 (4 steps)
  const [name, setName] = useState(
    student?.display_name && student.display_name !== 'Student' ? student.display_name : ''
  );
  const [age, setAge] = useState('19');
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [language, setLanguage] = useState<'EN' | 'हिन्दी' | 'తెలుగు'>('EN');

  const [stage, setStage] = useState<'Class 10' | 'Intermediate' | 'Undergrad' | 'Graduate'>('Undergrad');
  const [boardOrDegree, setBoardOrDegree] = useState('B.Tech');
  const [branch, setBranch] = useState(profile?.branch ?? 'Computer Science Engineering');
  const [year, setYear] = useState(profile?.academic_year ?? '2nd Year');

  const [interests, setInterests] = useState<string[]>(profile?.career_interests ?? []);
  const [strengths, setStrengths] = useState<string[]>(profile?.known_skills ?? []);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [customChip, setCustomChip] = useState('');
  const [showQuiz, setShowQuiz] = useState(false);
  const [riasecPicks, setRiasecPicks] = useState<Record<number, boolean>>({});

  const [goalChips, setGoalChips] = useState<string[]>([]);
  const [freeText, setFreeText] = useState('');
  const [githubUser, setGithubUser] = useState('');
  const [weeklyHours, setWeeklyHours] = useState(String(profile?.weekly_hours ?? 7));

  const [showResume, setShowResume] = useState(false);
  const [resumeText, setResumeText] = useState('');
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const toggle = (list: string[], setList: (v: string[]) => void, val: string) => {
    setList(list.includes(val) ? list.filter((i) => i !== val) : [...list, val]);
  };

  const applyRiasec = () => {
    const picked = RIASEC_STATEMENTS.filter((_, i) => riasecPicks[i]).map((s) => s.mapInterest);
    const merged = Array.from(new Set([...interests, ...picked]));
    setInterests(merged);
    setShowQuiz(false);
  };

  const handleResumeImport = async (pdfBase64?: string) => {
    setImporting(true);
    setErrors([]);
    try {
      const res = await apiRequest<{
        data: {
          education_level: string | null;
          branch: string | null;
          known_skills: string[];
          career_interests: string[];
        };
      }>('/resume-import', {
        method: 'POST',
        body: JSON.stringify(pdfBase64 ? { pdf_base64: pdfBase64 } : { text: resumeText }),
      });
      if (res.data.branch) setBranch(res.data.branch);
      if (res.data.known_skills.length) {
        setStrengths((prev) => Array.from(new Set([...prev, ...res.data.known_skills])));
      }
      if (res.data.career_interests.length) {
        setInterests((prev) => Array.from(new Set([...prev, ...res.data.career_interests])));
      }
      setShowResume(false);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : 'Resume import failed.']);
    } finally {
      setImporting(false);
    }
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrors(['PDF must be 2 MB or smaller.']);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const b64 = String(reader.result ?? '').split(',')[1] ?? '';
      void handleResumeImport(b64);
    };
    reader.readAsDataURL(file);
  };

  const validateStep = (): boolean => {
    const errs: string[] = [];
    if (step === 0) {
      if (!name.trim()) errs.push('Name is required.');
      const a = Number(age);
      if (Number.isNaN(a) || a < 10 || a > 60) errs.push('Age must be between 10 and 60.');
    }
    if (step === 2 && interests.length === 0) {
      errs.push('Select at least 1 interest (or run the 1-minute RIASEC quiz).');
    }
    if (step === 3) {
      if (freeText.length > 1000) errs.push('Goal notes must be 1000 characters or less.');
      if (
        (stage === 'Undergrad' || stage === 'Graduate') &&
        githubUser.trim() &&
        !/^[a-zA-Z0-9-]{1,39}$/.test(githubUser.trim())
      ) {
        errs.push('GitHub username may only contain letters, numbers, and hyphens.');
      }
    }
    setErrors(errs);
    return errs.length === 0;
  };

  const handleNext = async () => {
    if (!validateStep()) return;
    setSaving(true);
    try {
      const done = step === 3;
      await saveProfile({
        display_name: name.trim() || 'Student',
        education_level: `${stage} (${boardOrDegree})`,
        academic_year: year,
        branch,
        career_interests: interests,
        known_skills: strengths,
        skill_level: stage === 'Class 10' || stage === 'Intermediate' ? 'Beginner' : 'Intermediate',
        weekly_hours: Number(weeklyHours) || 7,
        biggest_difficulty: [
          city && stateName ? `${city}, ${stateName}` : city || stateName,
          `Lang:${language}`,
          goalChips.join(', '),
          freeText.trim(),
        ]
          .filter(Boolean)
          .join(' | ') || null,
        onboarding_completed: done,
      });
      if (done) {
        navigate('/base-camp');
      } else {
        setStep((s) => s + 1);
      }
    } catch (e) {
      setErrors([e instanceof Error ? e.message : 'Failed to save onboarding step.']);
    } finally {
      setSaving(false);
    }
  };

  const handleDemo = async () => {
    await loadDemoPersona('ananya');
    await refreshProfile();
    navigate('/base-camp');
  };

  return (
    <div className="max-w-2xl mx-auto py-4 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-[var(--text)]">
            Chapter 01: My Profile ({step + 1} of 4)
          </h1>
          <p className="text-xs text-[var(--text-muted)]">Who am I? Tell CareerOS where you start.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setShowResume((v) => !v)}>
            <FileText className="h-3.5 w-3.5" />
            <span>Import Resume</span>
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void handleDemo()}>
            Explore a demo student
          </Button>
        </div>
      </div>

      {/* 4-segment Progress Bar */}
      <div className="grid grid-cols-4 gap-2" aria-label="Onboarding progress">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-2 rounded-full transition-colors ${
              i <= step ? 'bg-[var(--accent)]' : 'bg-[var(--surface-2)]'
            }`}
          />
        ))}
      </div>

      {errors.length > 0 && (
        <ErrorBanner message={errors.join(' ')} onDismiss={() => setErrors([])} />
      )}

      {showResume && (
        <Card className="space-y-3 border-[var(--primary)]/40">
          <h2 className="text-sm font-semibold text-[var(--text)]">
            Resume Import (PDF up to 2 MB or Pasted Text)
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Files are never stored. Phone numbers and emails are automatically removed.
          </p>
          <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="text-xs" />
          <textarea
            rows={3}
            placeholder="Or paste your resume text here..."
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 text-xs text-[var(--text)]"
          />
          <Button
            size="sm"
            disabled={importing || resumeText.trim().length < 20}
            onClick={() => void handleResumeImport()}
          >
            {importing ? 'Extracting...' : 'Extract & Review'}
          </Button>
        </Card>
      )}

      <Card className="p-6 space-y-5">
        {step === 0 && (
          <div className="space-y-4">
            <Input
              label="Full Name (Required)"
              placeholder="e.g. Ananya"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Age (10–60)"
                type="number"
                min={10}
                max={60}
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[var(--text)]">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'EN' | 'हिन्दी' | 'తెలుగు')}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
                >
                  <option value="EN">English</option>
                  <option value="हिन्दी">हिन्दी</option>
                  <option value="తెలుగు">తెలుగు</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="State"
                placeholder="e.g. Andhra Pradesh, Maharashtra"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
              />
              <div className="space-y-1.5">
                <Input
                  label="City"
                  placeholder="e.g. Vijayawada, Pune"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
                <div className="flex flex-wrap gap-1">
                  {CITY_SUGGESTIONS.slice(0, 5).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCity(c)}
                      className="text-[11px] px-2 py-0.5 rounded bg-[var(--surface-2)] text-[var(--text-muted)] cursor-pointer"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <label className="block text-sm font-medium text-[var(--text)]">
              Education Stage
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['Class 10', 'Intermediate', 'Undergrad', 'Graduate'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStage(st);
                    setBoardOrDegree(
                      st === 'Class 10'
                        ? 'CBSE'
                        : st === 'Intermediate'
                        ? 'MPC'
                        : st === 'Undergrad'
                        ? 'B.Tech'
                        : 'M.Tech'
                    );
                  }}
                  className={`p-3 rounded-lg border text-sm font-medium cursor-pointer ${
                    stage === st
                      ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label={stage === 'Class 10' || stage === 'Intermediate' ? 'Board / Stream' : 'Degree'}
                value={boardOrDegree}
                onChange={(e) => setBoardOrDegree(e.target.value)}
              />
              <Input
                label="Branch / Specialisation"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
              />
              <Input
                label="Year / Class"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--text)]">
                Interests, Strengths &amp; Subjects
              </span>
              <Button size="sm" variant="secondary" onClick={() => setShowQuiz((q) => !q)}>
                <Sparkles className="h-3.5 w-3.5" />
                <span>{showQuiz ? 'Hide RIASEC Quiz' : '1-Min RIASEC Quiz (12 Qs)'}</span>
              </Button>
            </div>

            {showQuiz && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2 max-h-64 overflow-y-auto">
                {RIASEC_STATEMENTS.map((st, idx) => (
                  <label key={idx} className="flex items-start gap-2 text-xs text-[var(--text)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(riasecPicks[idx])}
                      onChange={(e) =>
                        setRiasecPicks((prev) => ({ ...prev, [idx]: e.target.checked }))
                      }
                    />
                    <span>
                      <strong>[{st.type}]</strong> {st.text}
                    </span>
                  </label>
                ))}
                <Button size="sm" onClick={applyRiasec}>
                  Apply Quiz to Interests
                </Button>
              </div>
            )}

            <div>
              <p className="text-xs text-[var(--text-muted)] mb-1.5">Interests (pick at least 1):</p>
              <div className="flex flex-wrap gap-1.5">
                {['Software Development', 'Data & AI', 'UI/UX Design', 'Cybersecurity', 'Medicine (MBBS)', 'Product Management'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggle(interests, setInterests, item)}
                    className={`px-3 py-1 rounded-full text-xs border cursor-pointer ${
                      interests.includes(item)
                        ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                        : 'bg-[var(--bg)] text-[var(--text-muted)] border-[var(--border)]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs text-[var(--text-muted)] mb-1.5">Strengths &amp; Skills:</p>
              <div className="flex flex-wrap gap-1.5">
                {['Python', 'Java', 'C', 'SQL', 'Git', 'Design', 'Communication', 'Biology'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggle(strengths, setStrengths, s)}
                    className={`px-3 py-1 rounded-full text-xs border cursor-pointer ${
                      strengths.includes(s)
                        ? 'bg-[var(--accent)]/20 text-[var(--accent)] border-[var(--accent)]'
                        : 'bg-[var(--bg)] text-[var(--text-muted)] border-[var(--border)]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add custom interest or subject..."
                value={customChip}
                onChange={(e) => setCustomChip(e.target.value)}
                className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--text)]"
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  if (customChip.trim()) {
                    setSubjects([...subjects, customChip.trim()]);
                    setInterests([...interests, customChip.trim()]);
                    setCustomChip('');
                  }
                }}
              >
                Add
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <p className="text-xs text-[var(--text-muted)] mb-1.5">
                Goals for {stage}:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(STAGE_GOALS[stage] ?? []).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggle(goalChips, setGoalChips, g)}
                    className={`px-3 py-1 rounded-full text-xs border cursor-pointer ${
                      goalChips.includes(g)
                        ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                        : 'bg-[var(--bg)] text-[var(--text-muted)] border-[var(--border)]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[var(--text)]">
                Anything else about your goals? (max 1000 chars)
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 text-sm text-[var(--text)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Weekly Learning Hours"
                type="number"
                min={1}
                max={80}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(e.target.value)}
              />
              {(stage === 'Undergrad' || stage === 'Graduate') && (
                <Input
                  label="GitHub Username (Optional)"
                  placeholder="e.g. sathwik328"
                  value={githubUser}
                  onChange={(e) => setGithubUser(e.target.value)}
                />
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-[var(--border)]">
          <Button
            variant="secondary"
            disabled={step === 0 || saving}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Button>
          <Button disabled={saving} onClick={() => void handleNext()}>
            {step === 3 ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            <span>{saving ? 'Saving...' : step === 3 ? 'Finish Onboarding' : 'Next'}</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
