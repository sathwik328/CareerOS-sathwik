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
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { ErrorBanner } from '../components/ui/ErrorBanner';

export function WelcomePage() {
  const { signup, login, startJourney, loading, error, clearError } = useAuth();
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
        navigate('/onboarding');
      } catch {
        // Error handled by AuthContext
      }
    } else {
      try {
        await login({ email: trimmedEmail, password });
        navigate('/overview');
      } catch {
        // Error handled by AuthContext
      }
    }
  };

  const handleDemo = async () => {
    setLocalError(null);
    clearError();
    try {
      await startJourney('Demo Student');
      navigate('/onboarding');
    } catch {
      // Error handled by AuthContext
    }
  };

  const displayError = localError ?? error;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111827] flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-[#E5E7EB] bg-white/80 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#0F766E] flex items-center justify-center text-white font-bold text-sm">
              N
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-[#111827]">
                NextStep
              </span>
              <span className="hidden sm:inline text-xs text-[#6B7280] ml-2">
                From career confusion to career clarity
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => openAuth('login')}>
              Sign In
            </Button>
            <Button size="sm" onClick={() => openAuth('signup')}>
              Get Started
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center py-10 sm:py-14 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto w-full">
          {!showAuth ? (
            <div className="space-y-12">
              {/* Screen 1: Public Landing Hero */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#0F766E] bg-[#CCFBF1]/70 px-3 py-1 rounded-md">
                    Personal AI Career Companion
                  </span>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111827] leading-[1.15]">
                    From career confusion to career clarity.
                  </h1>
                  <p className="text-base text-[#111827] font-medium leading-relaxed">
                    Your career doesn&apos;t need to be figured out all at once. Start
                    where you are. Discover where you could go. Build the skills and
                    experience to get there.
                  </p>
                  <p className="text-sm text-[#4B5563] leading-relaxed">
                    NextStep helps you explore career directions, create a personalized
                    roadmap, develop practical skills, build projects, discover
                    opportunities, and understand what to do next.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Button size="lg" onClick={() => openAuth('signup')}>
                      <span>Get Started</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={() => openAuth('login')}
                    >
                      Sign In
                    </Button>
                    <Button
                      variant="ghost"
                      size="lg"
                      disabled={loading}
                      onClick={() => void handleDemo()}
                    >
                      Try Demo Workspace
                    </Button>
                  </div>
                </div>

                {/* Clean Product Experience Preview */}
                <div className="lg:col-span-5">
                  <Card className="p-5 space-y-4 bg-white border-[#E5E7EB]">
                    <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                        Connected Career Journey
                      </span>
                      <span className="text-xs text-[#6B7280]">8 Stages</span>
                    </div>
                    <div className="space-y-2.5 text-sm">
                      {[
                        '1. Discover directions & test with experiments',
                        '2. Confirm goal & generate realistic roadmap',
                        '3. Close skill gaps with practical tasks',
                        '4. Build projects & record SkillProof evidence',
                        '5. Adapt weekly plans when life gets busy',
                      ].map((step) => (
                        <div
                          key={step}
                          className="flex items-center gap-2.5 rounded-lg bg-[#FAF9F6] px-3 py-2 border border-[#E5E7EB]/70"
                        >
                          <span className="h-2 w-2 rounded-full bg-[#0F766E] shrink-0" />
                          <span className="text-[#111827] text-xs sm:text-sm">
                            {step}
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>

              {/* Capabilities */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <Compass className="h-5 w-5 text-[#0F766E] mb-2.5" />
                  <h2 className="text-sm font-semibold text-[#111827]">
                    Career Experiment Lab
                  </h2>
                  <p className="text-xs text-[#4B5563] mt-1">
                    Try short, practical tasks in a field before committing to a goal.
                  </p>
                </Card>
                <Card>
                  <Map className="h-5 w-5 text-[#0F766E] mb-2.5" />
                  <h2 className="text-sm font-semibold text-[#111827]">
                    Personalized Roadmap
                  </h2>
                  <p className="text-xs text-[#4B5563] mt-1">
                    Short, medium, and long-term milestones matched to your background.
                  </p>
                </Card>
                <Card>
                  <ShieldCheck className="h-5 w-5 text-[#0F766E] mb-2.5" />
                  <h2 className="text-sm font-semibold text-[#111827]">SkillProof</h2>
                  <p className="text-xs text-[#4B5563] mt-1">
                    Evidence-based progression from Interested to Demonstrated.
                  </p>
                </Card>
                <Card>
                  <Layers className="h-5 w-5 text-[#0F766E] mb-2.5" />
                  <h2 className="text-sm font-semibold text-[#111827]">
                    Adaptive Recovery
                  </h2>
                  <p className="text-xs text-[#4B5563] mt-1">
                    Weekly plans that adjust realistically when exams or delays happen.
                  </p>
                </Card>
              </div>
            </div>
          ) : (
            /* Screen 2: Authentication Experience */
            <div className="max-w-md mx-auto space-y-4">
              <button
                type="button"
                onClick={() => setShowAuth(false)}
                className="inline-flex items-center gap-1.5 text-sm text-[#4B5563] hover:text-[#111827] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to home</span>
              </button>

              <Card className="p-6 sm:p-8 space-y-5">
                <div>
                  <h1 className="text-xl font-bold text-[#111827]">
                    {mode === 'signup' ? 'Create your NextStep account' : 'Welcome back'}
                  </h1>
                  <p className="text-xs text-[#4B5563] mt-1">
                    {mode === 'signup'
                      ? 'Save your progress and build your personalized career roadmap.'
                      : 'Sign in to restore your roadmap, skills, and weekly plan.'}
                  </p>
                </div>

                <div className="flex gap-2 border-b border-[#E5E7EB] pb-3">
                  <button
                    type="button"
                    onClick={() => openAuth('signup')}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-[#CCFBF1] text-[#0F766E]'
                        : 'text-[#4B5563] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuth('login')}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${
                      mode === 'login'
                        ? 'bg-[#CCFBF1] text-[#0F766E]'
                        : 'text-[#4B5563] hover:bg-[#F3F4F6]'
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
                      placeholder="e.g. Aarav"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={80}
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
                      className="block text-sm font-medium text-[#111827]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder={
                          mode === 'signup' ? 'At least 8 characters' : 'Enter your password'
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 pr-10 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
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

                  <div className="space-y-2.5 pt-2">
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
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full"
                      size="md"
                      disabled={loading}
                      onClick={() => void handleDemo()}
                    >
                      Try Demo Workspace (No Sign-Up)
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
