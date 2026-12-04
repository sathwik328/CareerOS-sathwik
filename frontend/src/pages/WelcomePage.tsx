import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { loadDemoPersona } from '../api/chapters';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ErrorBanner } from '../components/ui/ErrorBanner';

const I18N = {
  en: {
    eyebrow: 'A career guide for Indian students',
    h1a: 'From confusion to clarity,',
    h1b: 'one chapter at a time.',
    lead: 'Try a career before you choose it. See two futures side by side. Prove your skills. Every step is a suggestion you approve.',
    cta1: 'Start my journey',
    cta2: "Follow Ananya's route",
    or: 'Or jump in as',
  },
  hi: {
    eyebrow: 'भारतीय छात्रों के लिए करियर गाइड',
    h1a: 'भ्रम से स्पष्टता तक,',
    h1b: 'एक-एक अध्याय में।',
    lead: 'चुनने से पहले करियर को आज़माएँ। दो भविष्य साथ-साथ देखें। अपने कौशल साबित करें। हर कदम एक सुझाव है, जिसे आप मंज़ूर करते हैं।',
    cta1: 'मेरी यात्रा शुरू करें',
    cta2: 'अनन्या का सफ़र देखें',
    or: 'या ऐसे शुरू करें:',
  },
  te: {
    eyebrow: 'భారతీయ విద్యార్థుల కోసం కెరీర్ గైడ్',
    h1a: 'గందరగోళం నుండి స్పష్టత వరకు,',
    h1b: 'ఒక్కో అధ్యాయంగా.',
    lead: 'ఎంచుకునే ముందు కెరీర్ను ప్రయత్నించండి. రెండు భవిష్యత్తులను పక్కపక్కన చూడండి. మీ నైపుణ్యాలను నిరూపించుకోండి. ప్రతి అడుగు మీరు ఆమోదించే సూచన మాత్రమే.',
    cta1: 'నా ప్రయాణం మొదలుపెట్టండి',
    cta2: 'అనన్య ప్రయాణం చూడండి',
    or: 'లేదా ఇలా మొదలుపెట్టండి:',
  },
};

const ROUTE_STOPS = [
  {
    q: 'Who am I?',
    l: 'My Profile',
    tag: 'Discover',
    ai: 'Reads your answers and the interest quiz. Can import a resume once, then forgets the file.',
    get: 'A profile card every other chapter uses.',
    why: 'You review and can edit every answer. Nothing is guessed silently.',
  },
  {
    q: 'What fits me?',
    l: 'Test Drive',
    tag: 'Discover',
    ai: 'Runs a 3-minute role-play of a real job day, for example an ER doctor on a night shift.',
    get: 'An instinct score from how you decide, not what you tick.',
    why: 'Shows which choices moved the score. Not a personality label.',
  },
  {
    q: 'Which future do I choose?',
    l: 'Parallel Futures',
    tag: 'Discover',
    ai: 'Puts two careers side by side: exams, rupee cost, years to first salary, a day at 25.',
    get: 'A one-page parent brief in Telugu, Hindi or English.',
    why: 'Fees and dates link to the official source with a last-checked date.',
  },
  {
    q: 'How do I get there?',
    l: 'Roadmap',
    tag: 'Plan',
    ai: 'Builds dated milestones. When you miss one, it proposes a new route.',
    get: 'A route that bends instead of breaking.',
    why: 'A reroute never applies until you approve it.',
  },
  {
    q: 'Can I prove my skills?',
    l: 'Proof of Work',
    tag: 'Build',
    ai: 'Reads a public GitHub repo, then asks you to explain it in a short viva.',
    get: 'A Verified badge with a score and the evidence behind it.',
    why: 'Only the viva can verify a skill. Claims alone never count.',
  },
  {
    q: 'Am I ready for the job?',
    l: 'Gap Compiler',
    tag: 'Jobs',
    ai: 'Compares any job description with your proven skills.',
    get: 'A Hireability score, real gaps and a 4-week sprint added to your roadmap.',
    why: 'Each gap points to the line in the job post that caused it.',
  },
  {
    q: 'How do I present myself?',
    l: 'Resume Studio',
    tag: 'Identity',
    ai: 'Writes a resume, LinkedIn headline and 30-second pitch.',
    get: 'Text built only from work you have done.',
    why: 'Nothing is added that is not in your profile. Verified skills carry a check.',
  },
  {
    q: 'Can I crack the interview?',
    l: 'Interview Coach',
    tag: 'Identity',
    ai: 'Asks 5 questions at your level and listens to spoken answers.',
    get: 'A score per answer and a stronger version to try again.',
    why: 'Feedback quotes the part of your answer it refers to.',
  },
  {
    q: 'Who keeps me on track?',
    l: 'Agent HQ',
    tag: 'Agent',
    ai: 'A weekly cycle: reroute, scout opportunities, write your week.',
    get: 'A plan sized to your weekly hours, plus alerts.',
    why: 'Agents only propose. Every change waits in your approvals list.',
  },
];

const TICKER = [
  'ER Doctor',
  'UX Designer',
  'Chartered Accountant',
  'Data Scientist',
  'Medical Illustrator',
  'Civil Engineer',
  'Lawyer',
  'Biotech Researcher',
  'Backend Developer',
  'Product Manager',
];

const STATION_PTS: Array<[number, number]> = [
  [40, 400],
  [75, 345],
  [200, 250],
  [160, 185],
  [260, 150],
  [330, 158],
  [395, 140],
  [430, 95],
  [440, 60],
];

export function WelcomePage() {
  const { student, signup, login, startJourney, refreshProfile, loading, error, clearError } = useAuth();
  const [showAuth, setShowAuth] = useState(false);
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [lang, setLang] = useState<'en' | 'hi' | 'te'>('en');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('cos_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [activeStop, setActiveStop] = useState(0);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cos_theme', theme);
  }, [theme]);

  const openAuth = (targetMode: 'signup' | 'login') => {
    setMode(targetMode);
    setShowAuth(true);
    setLocalError(null);
    clearError();
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail.endsWith('@gmail.com')) {
      setLocalError('Please enter a valid @gmail.com address.');
      return;
    }

    if (mode === 'signup') {
      if (password.length < 8) {
        setLocalError('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match.');
        return;
      }
      try {
        await signup({
          email: trimmedEmail,
          password,
          confirm_password: confirmPassword,
          display_name: name.trim() || undefined,
        });
        navigate('/onboard');
      } catch {
        // Error handled by AuthContext
      }
    } else {
      try {
        await login({ email: trimmedEmail, password });
        navigate('/base-camp');
      } catch {
        // Error handled by AuthContext
      }
    }
  };

  const handleDemo = async (persona: 'ananya' | 'rohit') => {
    setLocalError(null);
    clearError();
    try {
      await startJourney(
        persona === 'ananya' ? 'Ananya (Sample Persona)' : 'Rohit (Sample Persona)'
      );
      await loadDemoPersona(persona);
      await refreshProfile();
      navigate('/base-camp');
    } catch {
      // handled
    }
  };

  const t = I18N[lang];
  const stop = ROUTE_STOPS[activeStop];
  const displayError = localError ?? error;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--primary)] focus:text-[var(--on-primary)]"
      >
        Skip to content
      </a>

      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="max-w-[1180px] mx-auto px-4 py-3 flex items-center gap-4 flex-wrap">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              setShowAuth(false);
            }}
            className="flex items-center gap-2.5 font-bold text-lg text-[var(--text)]"
          >
            <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
              <path
                d="M5 24 C 5 12, 15 18, 15 9 S 25 12, 25 5"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="5" cy="24" r="3.5" fill="var(--accent)" />
              <circle cx="25" cy="5" r="3.5" fill="var(--warm)" />
            </svg>
            <span>CareerOS</span>
          </a>

          {!showAuth && (
            <nav aria-label="Sections" className="hidden md:flex gap-5 ml-4 text-sm text-[var(--muted)]">
              <a href="#route" className="hover:text-[var(--text)]">
                The route
              </a>
              <a href="#better" className="hover:text-[var(--text)]">
                Why it works
              </a>
            </nav>
          )}

          <span className="flex-1" />

          <label className="font-mono-label flex items-center gap-2" htmlFor="landing-lang">
            <span className="hidden sm:inline">Language</span>
            <select
              id="landing-lang"
              value={lang}
              onChange={(e) => setLang(e.target.value as 'en' | 'hi' | 'te')}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text)]"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="te">తెలుగు</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label="Switch theme"
            className="w-9 h-9 grid place-items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Button
            size="sm"
            onClick={() => (student ? navigate('/base-camp') : openAuth('login'))}
          >
            {student ? 'Continue to Base Camp' : 'Open workspace'}
          </Button>
        </div>
      </header>

      <main id="content" className="flex-1">
        {!showAuth ? (
          <>
            {/* Hero */}
            <div className="max-w-[1180px] mx-auto px-4 pt-12 pb-8">
              <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 items-center">
                <div>
                  <p className="font-mono-label">{t.eyebrow}</p>
                  <h1 className="text-4xl sm:text-5xl lg:text-[4rem] font-bold mt-3 leading-[1.08]">
                    {t.h1a} <em className="not-italic text-[var(--accent)]">{t.h1b}</em>
                  </h1>
                  <p className="mt-5 text-[var(--muted)] text-lg max-w-xl">{t.lead}</p>

                  <div className="flex flex-wrap gap-3 mt-7">
                    <Button size="lg" onClick={() => openAuth('signup')}>
                      <span>{t.cta1}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      disabled={loading}
                      onClick={() => void handleDemo('ananya')}
                    >
                      {t.cta2}
                    </Button>
                  </div>

                  {displayError && (
                    <div className="mt-4">
                      <ErrorBanner
                        message={displayError}
                        onDismiss={() => {
                          setLocalError(null);
                          clearError();
                        }}
                      />
                    </div>
                  )}

                  <p className="mt-4 text-sm text-[var(--muted)]">
                    {t.or}{' '}
                    <button
                      type="button"
                      onClick={() => void handleDemo('rohit')}
                      className="text-[var(--accent)] underline cursor-pointer"
                    >
                      Rohit, a 3rd-year B.Tech student
                    </button>
                  </p>
                </div>

                {/* Animated Route Map Stage */}
                <div
                  aria-label="Illustration of a 9 station career route"
                  className="relative min-h-[420px] border border-[var(--border)] rounded-[28px] overflow-hidden bg-[var(--surface)]"
                  style={{
                    backgroundImage:
                      'radial-gradient(60% 50% at 70% 20%, var(--glow), transparent 70%)',
                  }}
                >
                  <svg
                    viewBox="0 0 500 440"
                    preserveAspectRatio="xMidYMid slice"
                    className="absolute inset-0 w-full h-full"
                    aria-hidden="true"
                  >
                    <path
                      className="route-ghost"
                      d="M40 400 C 40 300, 200 330, 200 250 S 120 170, 260 150 S 400 170, 440 60"
                    />
                    <path
                      className="route-line"
                      d="M40 400 C 40 300, 200 330, 200 250 S 120 170, 260 150 S 400 170, 440 60"
                    />
                    {STATION_PTS.map(([cx, cy], i) => (
                      <circle
                        key={i}
                        cx={cx}
                        cy={cy}
                        r={9}
                        fill={i < 3 ? 'var(--accent)' : 'var(--bg)'}
                        stroke={i < 3 ? 'var(--accent)' : 'var(--primary)'}
                        strokeWidth={3}
                      />
                    ))}
                    <circle cx={160} cy={185} r={7} fill="var(--warm)" />
                    <text
                      x={176}
                      y={189}
                      fill="var(--warm)"
                      style={{
                        fontFamily: 'var(--f-mono)',
                        fontSize: '11px',
                        letterSpacing: '0.1em',
                      }}
                    >
                      YOU ARE HERE
                    </text>
                  </svg>

                  <div
                    className="float-card absolute left-[5%] top-[8%] bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-3 max-w-[200px] text-xs"
                    style={{ boxShadow: 'var(--shadow)' }}
                  >
                    <span className="font-mono-label text-[var(--warm)] block">
                      Test drive · 3 min
                    </span>
                    <strong className="block text-sm mt-0.5">ER doctor, night shift</strong>
                    <span className="text-[var(--muted)]">Hyderabad</span>
                  </div>

                  <div
                    className="float-card absolute right-[5%] top-[30%] bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-3 max-w-[200px] text-xs"
                    style={{ boxShadow: 'var(--shadow)', animationDelay: '1.5s' }}
                  >
                    <span className="font-mono-label text-[var(--success)] block">Verified</span>
                    <strong className="block text-sm mt-0.5">React viva 85/100</strong>
                    <span className="text-[var(--muted)]">Checked against real code</span>
                  </div>

                  <div
                    className="float-card absolute left-[8%] bottom-[8%] bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-3 max-w-[210px] text-xs"
                    style={{ boxShadow: 'var(--shadow)', animationDelay: '3s' }}
                  >
                    <span className="font-mono-label block">Parent brief</span>
                    <strong className="block text-sm mt-0.5">అమ్మా, నాన్న, ఇది చదవండి</strong>
                    <span className="text-[var(--muted)]">తెలుగు · हिन्दी · EN</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Career Ticker */}
            <div className="ticker overflow-hidden border-y border-[var(--border)] my-8 py-3.5" aria-hidden="true">
              <div className="ticker-track text-base font-medium text-[var(--muted)]">
                {[...TICKER, ...TICKER].map((c, idx) => (
                  <span key={idx} className="whitespace-nowrap">
                    {c} <span className="text-[var(--primary)] ml-6">✦</span>
                  </span>
                ))}
              </div>
            </div>

            {/* 9-Stop Interactive Route */}
            <section id="route" className="max-w-[1180px] mx-auto px-4 py-12">
              <p className="font-mono-label">The route</p>
              <h2 className="text-3xl sm:text-4xl font-bold mt-2">
                Nine stops. One question each.
              </h2>
              <p className="text-[var(--muted)] mt-3 max-w-xl">
                Pick a stop to see what the AI does there, what you get, and how it stays honest.
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-8 mt-8 items-start">
                <ul className="relative space-y-1" role="tablist" aria-label="Chapters">
                  <div className="absolute left-[15px] top-4 bottom-4 border-l-2 border-dashed border-[var(--border)]" />
                  {ROUTE_STOPS.map((st, i) => {
                    const selected = i === activeStop;
                    return (
                      <li key={st.l} role="presentation">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveStop(i)}
                          className="flex items-center gap-4 w-full text-left py-2 pr-2 rounded-xl cursor-pointer"
                        >
                          <span
                            className={`relative z-10 w-8 h-8 rounded-full border-2 grid place-items-center text-xs shrink-0 transition-all ${
                              selected
                                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]'
                            }`}
                            style={
                              selected ? { boxShadow: '0 0 0 6px var(--glow)' } : undefined
                            }
                          >
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span>
                            <span className="block font-semibold text-base text-[var(--text)]">
                              {st.q}
                            </span>
                            <span className="block text-xs text-[var(--muted)]">{st.l}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div
                  role="tabpanel"
                  aria-live="polite"
                  className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-7 lg:sticky lg:top-24"
                >
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-[var(--surface-2)] text-[var(--accent)] text-xs font-mono">
                    {stop.tag}
                  </span>
                  <p className="font-mono-label mt-3">
                    Chapter {String(activeStop + 1).padStart(2, '0')} of 9
                  </p>
                  <h3 className="text-2xl font-bold mt-1">{stop.q}</h3>
                  <p className="text-sm text-[var(--muted)] mt-1">{stop.l}</p>

                  <dl className="mt-5 space-y-4 text-sm">
                    <div>
                      <dt className="font-mono-label text-[var(--accent)]">What the AI does</dt>
                      <dd className="text-[var(--muted)] mt-1">{stop.ai}</dd>
                    </div>
                    <div>
                      <dt className="font-mono-label text-[var(--accent)]">What you get</dt>
                      <dd className="text-[var(--muted)] mt-1">{stop.get}</dd>
                    </div>
                    <div>
                      <dt className="font-mono-label text-[var(--accent)]">How it stays honest</dt>
                      <dd className="text-[var(--muted)] mt-1">{stop.why}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>

            {/* Why It Works */}
            <section id="better" className="max-w-[1180px] mx-auto px-4 py-12">
              <p className="font-mono-label">Why it works</p>
              <h2 className="text-3xl font-bold mt-2 max-w-lg">
                Built for students on a slow phone and parents who worry.
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-7">
                {[
                  [
                    'Every fact shows its source',
                    'Fees, exam dates and scholarship deadlines carry an official link and a "last checked" date.',
                  ],
                  [
                    'Every score explains itself',
                    'Tap any number to see which of your actions moved it, and by how much. No black box.',
                  ],
                  [
                    'Works on weak networks',
                    'Your route is saved in your Supabase account and loads fast on mobile.',
                  ],
                  [
                    'A link your parents can open',
                    'Generate a read-only parent brief in Telugu, Hindi or English with one click.',
                  ],
                ].map(([title, desc]) => (
                  <div
                    key={title}
                    className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5"
                  >
                    <h3 className="text-base font-bold mb-2">{title}</h3>
                    <p className="text-sm text-[var(--muted)]">{desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Closing CTA */}
            <div className="max-w-[1180px] mx-auto px-4 pb-10">
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-8 flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold">Chapter one starts with you.</h2>
                <Button size="lg" onClick={() => openAuth('signup')}>
                  Start my journey
                </Button>
              </div>
              <footer className="pt-6 border-t border-[var(--border)] mt-8 text-xs text-[var(--muted)]">
                CareerOS — Sample data is marked as sample. Readiness scores are a progress
                signal, not a job guarantee.
              </footer>
            </div>
          </>
        ) : (
          /* Auth View */
          <div className="max-w-md mx-auto px-4 py-12 space-y-4">
            <button
              type="button"
              onClick={() => setShowAuth(false)}
              className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to CareerOS</span>
            </button>

            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 space-y-5">
              <h1 className="text-xl font-bold text-[var(--text)]">
                {mode === 'signup' ? 'Create your CareerOS account' : 'Sign in to CareerOS'}
              </h1>

              <div className="flex gap-2 border-b border-[var(--border)] pb-3">
                <button
                  type="button"
                  onClick={() => openAuth('signup')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('login')}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  Sign In
                </button>
              </div>

              {displayError && (
                <ErrorBanner
                  message={displayError}
                  onDismiss={() => {
                    setLocalError(null);
                    clearError();
                  }}
                />
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <Input
                    label="Full Name (optional)"
                    placeholder="e.g. Ananya"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                )}
                <Input
                  label="Gmail Address"
                  type="email"
                  placeholder="you@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-[var(--text)]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder={
                        mode === 'signup' ? 'At least 8 characters' : 'Enter password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 pr-10 text-sm text-[var(--text)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'signup' && (
                  <Input
                    label="Confirm Password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                )}

                <Button type="submit" className="w-full" size="lg" disabled={loading}>
                  <span>
                    {loading
                      ? 'Please wait...'
                      : mode === 'signup'
                      ? 'Create Account'
                      : 'Sign In'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
