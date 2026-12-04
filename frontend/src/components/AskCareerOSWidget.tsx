import { useState } from 'react';
import { MessageSquare, Mic, Volume2, X, Send, Loader2 } from 'lucide-react';
import { chatWithAgent, type StructuredRecommendation } from '../api/agent';
import {
  isSpeechRecognitionSupported,
  speakText,
  startVoiceInput,
  type SpeechLang,
} from '../utils/speech';

const STARTER_PROMPTS = [
  'What should I do next?',
  'Which skills am I missing for my goal?',
  'Am I ready to build a project?',
  'Help me plan my week realistically.',
];

export function AskCareerOSWidget({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<
    Array<{ role: 'user' | 'assistant'; text: string; rec?: StructuredRecommendation }>
  >([]);
  const [input, setInput] = useState('');
  const [lang, setLang] = useState<SpeechLang>('en-IN');
  const [loading, setLoading] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  if (!open) return null;

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    setVoiceNote(null);

    try {
      const res = await chatWithAgent(trimmed);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, rec: res.recommendation },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            err instanceof Error
              ? err.message
              : 'Unable to reach CareerOS Agent right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoice = () => {
    if (!isSpeechRecognitionSupported()) {
      setVoiceNote('Voice input is not supported in this browser. Please type your question.');
      return;
    }
    setVoiceNote('Listening...');
    startVoiceInput(
      lang,
      (transcript) => {
        setVoiceNote(null);
        setInput(transcript);
      },
      (msg) => setVoiceNote(msg)
    );
  };

  return (
    <div
      role="dialog"
      aria-label="Ask CareerOS"
      className="fixed bottom-16 right-4 z-50 w-[calc(100vw-2rem)] max-w-[380px] rounded-[20px] border border-[var(--border)] bg-[var(--surface)] flex flex-col max-h-[70vh]"
      style={{ boxShadow: 'var(--shadow)' }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[var(--accent)]" />
          <span className="font-semibold text-sm text-[var(--text)]">Ask CareerOS</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Voice and read-aloud language"
            value={lang}
            onChange={(e) => setLang(e.target.value as SpeechLang)}
            className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs text-[var(--text)]"
          >
            <option value="en-IN">EN (India)</option>
            <option value="hi-IN">हिन्दी</option>
            <option value="te-IN">తెలుగు</option>
          </select>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask CareerOS"
            className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-xs text-[var(--text-muted)]">
              Try asking one of these based on your saved profile:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STARTER_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void sendMessage(p)}
                  className="text-left text-xs px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--primary)] cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={`rounded-lg p-3 text-xs leading-relaxed ${
              m.role === 'user'
                ? 'bg-[var(--primary)] text-white ml-8'
                : 'bg-[var(--surface-2)] text-[var(--text)] mr-6 border border-[var(--border)]'
            }`}
          >
            <p>{m.text}</p>
            {m.role === 'assistant' && (
              <div className="mt-2 flex items-center justify-between pt-2 border-t border-[var(--border)]">
                {m.rec && (
                  <span className="text-[11px] text-[var(--accent)] font-medium">
                    Next: {m.rec.title}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => speakText(m.text, lang)}
                  aria-label="Read aloud"
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Listen</span>
                </button>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
            <span>Checking your profile & roadmap...</span>
          </div>
        )}
        {voiceNote && <p className="text-xs text-[var(--warning)]">{voiceNote}</p>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="p-3 border-t border-[var(--border)] flex items-center gap-2"
      >
        <button
          type="button"
          onClick={handleVoice}
          aria-label="Voice input"
          className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
        >
          <Mic className="h-4 w-4" />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask CareerOS..."
          className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm text-[var(--text)]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="p-2 rounded-lg bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
