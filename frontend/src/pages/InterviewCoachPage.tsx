import { useEffect, useState } from 'react';
import { Mic } from 'lucide-react';
import {
  getInterviewSessions,
  submitInterview,
  type InterviewSession,
} from '../api/chapters';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { isSpeechRecognitionSupported, startVoiceInput } from '../utils/speech';

const DEFAULT_QUESTIONS = [
  'Tell me about yourself and a project or skill you are most proud of.',
  'Describe a bug or problem you debugged recently. How did you isolate it?',
  'Why are you interested in this role and how are you preparing for it?',
  'Explain one core concept from your strongest technical skill in simple words.',
  'If you have two urgent deadlines in the same week, how do you prioritize?',
];

export function InterviewCoachPage() {
  const [role, setRole] = useState('Software Engineer');
  const [level, setLevel] = useState('Beginner');
  const [answers, setAnswers] = useState<string[]>(Array(5).fill(''));
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    getInterviewSessions()
      .then(setSessions)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load sessions.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleVoiceFor = (idx: number) => {
    if (!isSpeechRecognitionSupported()) {
      setError('Voice input is not supported in this browser. Please type your answer.');
      return;
    }
    startVoiceInput(
      'en-IN',
      (text) =>
        setAnswers((prev) => prev.map((a, i) => (i === idx ? `${a} ${text}`.trim() : a))),
      (msg) => setError(msg)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const qa = DEFAULT_QUESTIONS.map((q, i) => ({ question: q, answer: answers[i] ?? '' }));
      await submitInterview(role, level, qa);
      setAnswers(Array(5).fill(''));
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate interview.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading Interview Coach..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)]">
          Chapter 08: Interview Coach
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Answer 5 level-appropriate questions by voice or text, get scored, and compare
          against stronger sample answers.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Target Role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[var(--text)]">Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
          </div>

          {DEFAULT_QUESTIONS.map((q, idx) => (
            <div key={q} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs sm:text-sm font-medium text-[var(--text)]">
                  Q{idx + 1}. {q}
                </label>
                <button
                  type="button"
                  onClick={() => handleVoiceFor(idx)}
                  aria-label={`Record answer for question ${idx + 1}`}
                  className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline cursor-pointer shrink-0"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Speak</span>
                </button>
              </div>
              <textarea
                rows={2}
                value={answers[idx]}
                onChange={(e) =>
                  setAnswers((prev) => prev.map((a, i) => (i === idx ? e.target.value : a)))
                }
                placeholder="Type or speak your answer..."
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 text-sm text-[var(--text)]"
              />
            </div>
          ))}

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Scoring...' : 'Submit Mock Interview'}
          </Button>
        </form>
      </Card>

      {sessions.map((s) => (
        <Card key={s.id} className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text)]">
              {s.role} ({s.level})
            </h2>
            <Badge variant="teal">Score: {s.average_score}/10</Badge>
          </div>
          <div className="space-y-2 text-xs">
            {s.questions.map((q, i) => (
              <div
                key={i}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 space-y-1"
              >
                <p className="font-semibold text-[var(--text)]">
                  Q{i + 1}: {q.question} ({q.score}/10)
                </p>
                <p className="text-[var(--text-muted)]">Sample: {q.sample_answer}</p>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
