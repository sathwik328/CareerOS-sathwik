import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ErrorBanner } from '../components/ui/ErrorBanner';

const INTERESTS = [
  'Drawing and art',
  'Maths puzzles',
  'Helping people',
  'Building things',
  'Science experiments',
  'Money and finance',
  'Writing stories',
  'Fixing gadgets',
];

const STRENGTHS = [
  'Logical thinking',
  'Good with people',
  'Calm under pressure',
  'Creative ideas',
  'Patient with details',
];

const STAGE_GOALS: Record<string, string[]> = {
  'Class 10': [
    'Choose the right stream',
    'Understand careers in medicine',
    'Understand careers in tech',
    'Find scholarships',
  ],
  Intermediate: [
    'Pick the right degree and college',
    'Prepare for entrance exams',
    'Explore careers beyond engineering and medicine',
  ],
  Undergraduate: [
    'Get my first internship',
    'Crack campus placements',
    'Build a strong project portfolio',
    'Win a hackathon',
  ],
  Graduate: [
    'Switch to a new role',
    'Get my first job',
    'Upskill for a promotion',
    'Prepare for higher studies abroad',
  ],
};

const RIASEC_QS: Array<[string, string, string]> = [
  ['realistic', 'I like taking things apart to see how they work.', 'Building things'],
  ['investigative', 'I keep asking why something happens.', 'Science experiments'],
  ['artistic', 'I lose track of time drawing, writing or making music.', 'Drawing and art'],
  ['social', 'Friends come to me when they need help or advice.', 'Helping people'],
  ['enterprising', 'I like being in charge of a group project.', 'Money and finance'],
  ['conventional', 'I like making lists, plans and timetables.', 'Maths puzzles'],
  ['realistic', 'I would rather build or repair something than read about it.', 'Fixing gadgets'],
  ['investigative', 'I enjoy maths puzzles or science experiments.', 'Maths puzzles'],
  ['artistic', 'I notice how things look and like to redesign them.', 'Drawing and art'],
  ['social', 'I would enjoy a job caring for or teaching people.', 'Helping people'],
  ['enterprising', 'I could convince people to try my idea or product.', 'Money and finance'],
  ['conventional', 'I like keeping accounts or data neat and correct.', 'Maths puzzles'],
];

export function OnboardingPage() {
  const { student, profile, saveProfile } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [name, setName] = useState(
    student?.display_name && student.display_name !== 'Student' ? student.display_name : ''
  );
  const [age, setAge] = useState('19');
  const [stateName, setStateName] = useState('Telangana');
  const [city, setCity] = useState('');
  const [lang, setLang] = useState<'en' | 'hi' | 'te'>('en');

  const [stage, setStage] = useState<'Class 10' | 'Intermediate' | 'Undergraduate' | 'Graduate'>(
    'Undergraduate'
  );
  const [board, setBoard] = useState('B.Tech');
  const [spec, setSpec] = useState(profile?.branch ?? 'Computer Science Engineering');

  const [interests, setInterests] = useState<string[]>(profile?.career_interests ?? []);
  const [strengths, setStrengths] = useState<string[]>(profile?.known_skills ?? []);
  const [goals, setGoals] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [gh, setGh] = useState('');
  const [quizPicks, setQuizPicks] = useState<Record<number, boolean>>({});

  const [showResumeBox, setShowResumeBox] = useState(false);
  const [resumeText, setResumeText] = useState('');
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const toggle = (list: string[], setList: (v: string[]) => void, val: string) => {
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const applyQuiz = (nextPicks: Record<number, boolean>) => {
    setQuizPicks(nextPicks);
    const added = RIASEC_QS.filter((_, i) => nextPicks[i]).map((q) => q[2]);
    if (added.length) {
      setInterests((prev) => Array.from(new Set([...prev, ...added])));
    }
  };

  const handleResumeImport = async (pdfBase64?: string) => {
    setImporting(true);
    setErrors([]);
    try {
      const res = await apiRequest<{
        data: {
          branch: string | null;
          known_skills: string[];
          career_interests: string[];
        };
      }>('/resume-import', {
        method: 'POST',
        body: JSON.stringify(pdfBase64 ? { pdf_base64: pdfBase64 } : { text: resumeText }),
      });
      if (res.data.branch) setSpec(res.data.branch);
      if (res.data.known_skills.length) {
        setStrengths((prev) => Array.from(new Set([...prev, ...res.data.known_skills])));
      }
      if (res.data.career_interests.length) {
        setInterests((prev) => Array.from(new Set([...prev, ...res.data.career_interests])));
      }
      setShowResumeBox(false);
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

  const validate = (): boolean => {
    const errs: string[] = [];
    if (step === 0) {
      if (!name.trim()) errs.push('Please tell us your name.');
      const a = Number(age);
      if (!a || a < 10 || a > 60) errs.push('Age must be between 10 and 60.');
    }
    if (step === 2 && interests.length === 0) {
      errs.push('Pick at least one interest.');
    }
    if (step === 3 && gh.trim() && !/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(gh.trim())) {
      errs.push('That does not look like a GitHub username.');
    }
    setErrors(errs);
    return errs.length === 0;
  };

  const handleNext = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const done = step === 3;
      await saveProfile({
        display_name: name.trim() || 'Student',
        education_level: `${stage} (${board})`,
        branch: spec,
        career_interests: interests,
        known_skills: strengths,
        skill_level: stage === 'Class 10' || stage === 'Intermediate' ? 'Beginner' : 'Intermediate',
        weekly_hours: 7,
        biggest_difficulty: [city ? `${city}, ${stateName}` : stateName, `Lang:${lang}`, goals.join(', '), notes.trim()]
          .filter(Boolean)
          .join(' | '),
        onboarding_completed: done,
      });
      if (done) {
        navigate('/base-camp');
      } else {
        setStep((s) => s + 1);
      }
    } catch (e) {
      setErrors([e instanceof Error ? e.message : 'Failed to save profile.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-8 items-start">
      <div>
        <p className="font-mono-label">Chapter 01 of 9 · Who am I?</p>
        <h1 className="text-3xl font-bold mt-1">Tell us about you</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Four short steps. Saved securely to your CareerOS profile.
        </p>

        {/* 4-segment bar */}
        <div className="grid grid-cols-4 gap-2 my-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
              <div
                className={`h-full bg-[var(--accent)] transition-transform duration-500 origin-left ${
                  i <= step ? 'scale-x-100' : 'scale-x-0'
                }`}
              />
            </div>
          ))}
        </div>

        {errors.length > 0 && (
          <div className="mb-4">
            <ErrorBanner message={errors.join(' ')} onDismiss={() => setErrors([])} />
          </div>
        )}

        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[22px] p-6 space-y-5">
          {/* Resume Import Drop Box */}
          <div className="border border-dashed border-[var(--border)] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong className="text-sm block">Have a resume?</strong>
              <span className="text-xs text-[var(--muted)]">
                Upload a PDF (up to 2 MB) or paste text. Never stored; emails &amp; phones dropped.
              </span>
            </div>
            <Button
              size="sm"
              variant="secondary"
              type="button"
              onClick={() => setShowResumeBox((v) => !v)}
            >
              {showResumeBox ? 'Hide' : 'Import Resume'}
            </Button>
          </div>

          {showResumeBox && (
            <div className="space-y-3 rounded-xl bg-[var(--surface-2)] p-4">
              <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="text-xs" />
              <textarea
                rows={3}
                placeholder="Or paste resume text..."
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
            </div>
          )}

          {step === 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
                <Input
                  label="Age"
                  type="number"
                  min={10}
                  max={60}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[var(--text)]">State</label>
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
                  >
                    {['Telangana', 'Andhra Pradesh', 'Karnataka', 'Maharashtra', 'Tamil Nadu', 'Delhi', 'Uttar Pradesh', 'Other'].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <Input
                  label="City or town"
                  placeholder="e.g. Vijayawada, Pune"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
              <div>
                <span className="block text-sm font-medium text-[var(--text)] mb-2">
                  Preferred language
                </span>
                <div className="flex flex-wrap gap-2">
                  {([
                    ['en', 'English'],
                    ['hi', 'हिन्दी'],
                    ['te', 'తెలుగు'],
                  ] as const).map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      aria-pressed={lang === code}
                      onClick={() => setLang(code)}
                      className={`px-3.5 py-1.5 rounded-full text-sm border cursor-pointer ${
                        lang === code
                          ? 'bg-[var(--primary)] border-[var(--primary)] text-[var(--on-primary)]'
                          : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <span className="block text-sm font-medium text-[var(--text)]">
                Where are you in your studies?
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([
                  ['Class 10', 'Finished Class 10', 'Choosing a stream'],
                  ['Intermediate', 'Intermediate, 11 to 12', 'Choosing a degree'],
                  ['Undergraduate', 'Undergraduate', 'Skills, projects, internships'],
                  ['Graduate', 'Graduate or working', 'Next move or reskilling'],
                ] as const).map(([val, title, sub]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={stage === val}
                    onClick={() => {
                      setStage(val);
                      setGoals([]);
                    }}
                    className={`text-left rounded-xl p-3.5 border bg-[var(--surface-2)] cursor-pointer ${
                      stage === val ? 'border-[var(--accent)]' : 'border-[var(--border)]'
                    }`}
                    style={stage === val ? { boxShadow: '0 0 0 3px var(--glow)' } : undefined}
                  >
                    <strong className="block text-sm">{title}</strong>
                    <span className="text-xs text-[var(--muted)]">{sub}</span>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={stage === 'Class 10' ? 'Board' : stage === 'Intermediate' ? 'Stream' : 'Degree'}
                  value={board}
                  onChange={(e) => setBoard(e.target.value)}
                />
                <Input
                  label="Subject or specialisation"
                  value={spec}
                  onChange={(e) => setSpec(e.target.value)}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <span className="block text-sm font-medium text-[var(--text)] mb-2">
                  What do you enjoy? Pick at least one.
                </span>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={interests.includes(item)}
                      onClick={() => toggle(interests, setInterests, item)}
                      className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer ${
                        interests.includes(item)
                          ? 'bg-[var(--primary)] border-[var(--primary)] text-[var(--on-primary)]'
                          : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-[var(--text)] mb-2">
                  What are you good at?
                </span>
                <div className="flex flex-wrap gap-2">
                  {STRENGTHS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={strengths.includes(s)}
                      onClick={() => toggle(strengths, setStrengths, s)}
                      className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer ${
                        strengths.includes(s)
                          ? 'bg-[var(--primary)] border-[var(--primary)] text-[var(--on-primary)]'
                          : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <details className="border border-dashed border-[var(--border)] rounded-xl p-3.5">
                <summary className="cursor-pointer text-sm font-semibold">
                  Not sure? Take the 1-minute interest quiz (12 statements)
                </summary>
                <div className="mt-3 space-y-2 max-h-56 overflow-y-auto">
                  {RIASEC_QS.map((q, i) => (
                    <label key={i} className="flex items-start gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(quizPicks[i])}
                        onChange={(e) => applyQuiz({ ...quizPicks, [i]: e.target.checked })}
                        className="mt-0.5 accent-[var(--primary)]"
                      />
                      <span>{q[1]}</span>
                    </label>
                  ))}
                </div>
              </details>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <span className="block text-sm font-medium text-[var(--text)] mb-2">
                  What would you like CareerOS to help with?
                </span>
                <div className="flex flex-wrap gap-2">
                  {(STAGE_GOALS[stage] ?? []).map((g) => (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={goals.includes(g)}
                      onClick={() => toggle(goals, setGoals, g)}
                      className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer ${
                        goals.includes(g)
                          ? 'bg-[var(--primary)] border-[var(--primary)] text-[var(--on-primary)]'
                          : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text)] mb-1">
                  Anything else? Dreams, goals or worries
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. My parents want me to do MBBS, but I love drawing"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 text-sm text-[var(--text)]"
                />
              </div>
              <Input
                label="GitHub username (optional, used for Proof of Work)"
                value={gh}
                onChange={(e) => setGh(e.target.value)}
                maxLength={39}
              />
            </div>
          )}

          <div className="flex justify-between pt-3">
            <Button
              type="button"
              variant="ghost"
              disabled={step === 0 || saving}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              Back
            </Button>
            <Button type="button" disabled={saving} onClick={() => void handleNext()}>
              {saving ? 'Saving...' : step === 3 ? 'Save and open Base Camp' : 'Next'}
            </Button>
          </div>
        </div>
      </div>

      {/* Live Sticky Profile Card */}
      <aside
        aria-live="polite"
        className="lg:sticky lg:top-20 rounded-3xl border border-[var(--border)] p-6 space-y-4"
        style={{
          background: 'linear-gradient(160deg, var(--surface-2), var(--surface))',
        }}
      >
        <p className="font-mono-label">Your profile card · live</p>
        <h2 className="text-2xl font-bold">{name.trim() || 'Your name'}</h2>
        <div className="text-sm text-[var(--muted)] space-y-1">
          <p>{[city.trim(), stateName].filter(Boolean).join(', ')}</p>
          <p>{stage}</p>
        </div>
        <div>
          <p className="font-mono-label mb-1.5">Interests</p>
          <div className="flex flex-wrap gap-1.5">
            {interests.length ? (
              interests.map((i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-full text-xs border border-[var(--border)] bg-[var(--surface)]"
                >
                  {i}
                </span>
              ))
            ) : (
              <span className="text-xs text-[var(--muted)]">None yet</span>
            )}
          </div>
        </div>
        <div>
          <p className="font-mono-label mb-1.5">Goals</p>
          <div className="flex flex-wrap gap-1.5">
            {goals.length ? (
              goals.map((g) => (
                <span
                  key={g}
                  className="px-2.5 py-1 rounded-full text-xs border border-[var(--border)] bg-[var(--surface)]"
                >
                  {g}
                </span>
              ))
            ) : (
              <span className="text-xs text-[var(--muted)]">None yet</span>
            )}
          </div>
        </div>
        <p className="text-xs text-[var(--muted)] pt-2">
          Every agent uses this card. You can edit it any time.
        </p>
      </aside>
    </div>
  );
}
