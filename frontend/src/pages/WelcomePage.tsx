import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  ShieldCheck,
  Layers,
  Map,
  Eye,
  EyeOff,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { loadDemoPersona } from '../api/chapters';
import { CHAPTERS } from '../config/chapters';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { ErrorBanner } from '../components/ui/ErrorBanner';

const TICKER_CAREERS = [
  'Software Engineer',
  'Data & AI Engineer',
  'Product Designer',
  'Cybersecurity Analyst',
  'Cloud Architect',
  'Full-Stack Developer',
  'Research Scientist',
];

export function WelcomePage() {
  const { signup, login, startJourney, refreshProfile, loading, error, clearError } = useAuth();
  const [showAuth, setShowAuth] = useState(false);
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const navigate = useNavigate();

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

  const handleDemoPersona = async (persona: 'ananya' | 'rohit') => {
    setLocalError(null);
    clearError();
    try {
      await startJourney(persona === 'ananya' ? 'Ananya (Sample Persona)' : 'Rohit (Sample Persona)');
      await loadDemoPersona(persona);
      await refreshProfile();
      navigate('/base-camp');
    } catch {
      // handled
    }
  };

  const displayError = localError ?? error;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[var(--primary)] flex items-center justify-center text-white font-bold text-sm">
              C
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-[var(--text)]">
                CareerOS
              </span>
              <span className="hidden sm:inline text-xs text-[var(--text-muted)] ml-2">
                From career confusion to career clarity
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => openAuth('login')}>
              Sign In
            </Button>
            <Button size="sm" onClick={() => openAuth('signup')}>
              Open Workspace
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 py-10 sm:py-14 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto w-full">
          {!showAuth ? (
            <div className="space-y-14">
              {/* Hero with 3 actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[var(--accent)] bg-[var(--accent)]/15 px-3 py-1 rounded-md">
                    AI Career Companion for Indian Students
                  </span>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[var(--text)] leading-[1.15]">
                    From career confusion to career clarity.
                  </h1>
                  <p className="text-base text-[var(--text-muted)] leading-relaxed max-w-xl">
                    CareerOS guides you through 9 structured chapters — from testing a career
                    day-in-the-life and briefing your parents, to verifying skills on GitHub
                    and preparing for interviews.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Button size="lg" onClick={() => openAuth('signup')}>
                      <span>Start Your Journey</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      disabled={loading}
                      onClick={() => void handleDemoPersona('ananya')}
                    >
                      Follow Ananya&apos;s Story (Class 10)
                    </Button>
                    <Button
                      variant="ghost"
                      size="md"
                      disabled={loading}
                      onClick={() => void handleDemoPersona('rohit')}
                    >
                      Jump to Rohit&apos;s Story (3rd Yr IT)
                    </Button>
                  </div>
                </div>

                {/* Floating Cards Illustration */}
                <div className="lg:col-span-5 grid gap-3">
                  <Card className="border-[var(--primary)]/40 bg-[var(--surface)]">
                    <span className="text-[11px] font-semibold text-[var(--accent)]">
                      BASE CAMP · READINESS SIGNAL
                    </span>
                    <p className="text-lg font-bold text-[var(--text)] mt-1">
                      9 Connected Chapters
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Direction, Proven Skills, Roadmap, Applications, Interview &amp; Resume.
                    </p>
                  </Card>
                  <Card className="bg-[var(--surface-2)]">
                    <span className="text-[11px] font-semibold text-[var(--warm)]">
                      HUMAN-IN-THE-LOOP AI
                    </span>
                    <p className="text-sm font-semibold text-[var(--text)] mt-1">
                      Agents only propose. You approve.
                    </p>
                  </Card>
                </div>
              </div>

              {/* Career Ticker */}
              <div className="flex flex-wrap gap-2 py-3 border-y border-[var(--border)]">
                {TICKER_CAREERS.map((c) => (
                  <span
                    key={c}
                    className="px-3 py-1 rounded-full text-xs border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
                  >
                    {c}
                  </span>
                ))}
              </div>

              {/* 8 Area Cards */}
              <div>
                <h2 className="text-xl font-bold text-[var(--text)] mb-4">
                  Explore the CareerOS Chapters
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {CHAPTERS.slice(0, 8).map((ch) => (
                    <Card key={ch.num} className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-[var(--accent)]">
                        CHAPTER {ch.num}
                      </span>
                      <h3 className="text-sm font-semibold text-[var(--text)]">{ch.label}</h3>
                      <p className="text-xs text-[var(--text-muted)]">{ch.question}</p>
                    </Card>
                  ))}
                </div>
              </div>

              {/* 3 Principles Band */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <Compass className="h-5 w-5 text-[var(--accent)] mb-2" />
                  <h3 className="text-sm font-semibold text-[var(--text)]">
                    Evidence Before Claims
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Skills are marked Verified only after GitHub checks and a short viva.
                  </p>
                </Card>
                <Card>
                  <Map className="h-5 w-5 text-[var(--primary)] mb-2" />
                  <h3 className="text-sm font-semibold text-[var(--text)]">
                    Deterministic Math + AI Explanations
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Readiness scores, gaps, and hours are computed transparently.
                  </p>
                </Card>
                <Card>
                  <ShieldCheck className="h-5 w-5 text-[var(--warm)] mb-2" />
                  <h3 className="text-sm font-semibold text-[var(--text)]">
                    Built for Indian Students
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Supports English, हिन्दी, and తెలుగు with Parent Briefs and local exams.
                  </p>
                </Card>
              </div>
            </div>
          ) : (
            <div className="max-w-md mx-auto space-y-4">
              <button
                type="button"
                onClick={() => setShowAuth(false)}
                className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to home</span>
              </button>

              <Card className="p-6 sm:p-8 space-y-5">
                <h1 className="text-xl font-bold text-[var(--text)]">
                  {mode === 'signup' ? 'Create your CareerOS account' : 'Sign in to CareerOS'}
                </h1>

                <div className="flex gap-2 border-b border-[var(--border)] pb-3">
                  <button
                    type="button"
                    onClick={() => openAuth('signup')}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-[var(--primary)] text-white'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuth('login')}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${
                      mode === 'login'
                        ? 'bg-[var(--primary)] text-white'
                        : 'text-[var(--text-muted)]'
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
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] cursor-pointer"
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
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
