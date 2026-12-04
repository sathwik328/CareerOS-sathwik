import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, Sun, Moon, User } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { CHAPTERS } from '../../config/chapters';
import { NextChapterFooter } from './NextChapterFooter';
import { AskCareerOSWidget } from '../AskCareerOSWidget';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { useAuth } from '../../context/AuthContext';

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('cos_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const { pathname } = useLocation();
  const { profile } = useAuth();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cos_theme', theme);
  }, [theme]);

  const currentChapter = CHAPTERS.find((c) => c.href === pathname);
  const doneChapters = new Set<string>();
  if (profile?.onboarding_completed) doneChapters.add('01');

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-[var(--primary)] focus:text-[var(--on-primary)]"
      >
        Skip to content
      </a>

      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="max-w-[1180px] mx-auto px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-1.5 rounded-lg text-[var(--muted)] hover:bg-[var(--surface)]"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/base-camp" className="flex items-center gap-2 font-bold text-base">
            <svg width="26" height="26" viewBox="0 0 30 30" aria-hidden="true">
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
          </Link>

          <span className="hidden sm:inline text-xs text-[var(--muted)] ml-2">
            {currentChapter
              ? `Chapter ${currentChapter.num} of 09 · ${currentChapter.label}`
              : 'Base Camp'}
          </span>

          <span className="flex-1" />

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label="Switch theme"
            className="w-9 h-9 grid place-items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            to="/account"
            aria-label="Account"
            className="w-9 h-9 grid place-items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
          >
            <User className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <div className="max-w-[1180px] w-full mx-auto flex-1 flex px-4">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          doneChapters={doneChapters}
        />

        <main id="main-content" className="flex-1 py-6 lg:pl-7 min-w-0">
          <ErrorBoundary panelName={currentChapter?.label ?? 'CareerOS'}>
            <Outlet />
            <NextChapterFooter />
          </ErrorBoundary>
        </main>
      </div>

      {/* Floating Ask CareerOS FAB */}
      <button
        type="button"
        onClick={() => setChatOpen((o) => !o)}
        aria-expanded={chatOpen}
        className="fixed right-4 bottom-4 z-30 px-4 py-2.5 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-sm hover:bg-[var(--primary-hover)] cursor-pointer"
        style={{ boxShadow: 'var(--shadow)' }}
      >
        Ask CareerOS
      </button>

      <AskCareerOSWidget open={chatOpen} onClose={() => setChatOpen(false)} />
    </div>
  );
}
