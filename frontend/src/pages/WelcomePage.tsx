import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, ShieldCheck, Layers } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { ErrorBanner } from '../components/ui/ErrorBanner';

export function WelcomePage() {
  const { signup, login, startJourney, loading, error, clearError } = useAuth();
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const navigate = useNavigate();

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
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto w-full space-y-8">
        <div className="space-y-3">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#0F766E] bg-[#CCFBF1]/70 px-3 py-1 rounded-md">
            NextStep
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827]">
            From career confusion to career clarity.
          </h1>
          <p className="text-base text-[#4B5563] max-w-2xl leading-relaxed">
            NextStep is your personal career progression system. It remembers where you
            stand, helps you test career directions, builds evidence-backed skills, and
            guides what you should do next.
          </p>
        </div>

        <Card className="p-6 sm:p-8 space-y-5">
          <div className="flex gap-2 border-b border-[#E5E7EB] pb-3">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setLocalError(null);
                clearError();
              }}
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
              onClick={() => {
                setMode('login');
                setLocalError(null);
                clearError();
              }}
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
            <Input
              label="Password"
              type="password"
              placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {mode === 'signup' && (
              <Input
                label="Confirm Password"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" size="lg" disabled={loading}>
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
                size="lg"
                disabled={loading}
                onClick={() => void handleDemo()}
              >
                Try Demo Workspace
              </Button>
            </div>
          </form>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <Compass className="h-5 w-5 text-[#0F766E] mb-2" />
            <h3 className="text-sm font-semibold text-[#111827]">Career Experiment Lab</h3>
            <p className="text-xs text-[#4B5563] mt-1">
              Test real career fields with short practical activities before committing.
            </p>
          </Card>
          <Card>
            <ShieldCheck className="h-5 w-5 text-[#0F766E] mb-2" />
            <h3 className="text-sm font-semibold text-[#111827]">SkillProof</h3>
            <p className="text-xs text-[#4B5563] mt-1">
              Track skills from interested to demonstrated with real evidence.
            </p>
          </Card>
          <Card>
            <Layers className="h-5 w-5 text-[#0F766E] mb-2" />
            <h3 className="text-sm font-semibold text-[#111827]">Adaptive Planning</h3>
            <p className="text-xs text-[#4B5563] mt-1">
              Roadmaps and weekly plans that adapt to your real-life schedule.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
