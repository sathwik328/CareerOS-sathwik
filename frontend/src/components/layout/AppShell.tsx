import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, MessageSquare, Sun, Moon, User } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { CHAPTERS } from '../../config/chapters';
import { NextChapterFooter } from './NextChapterFooter';
import { AskCareerOSWidget } from '../AskCareerOSWidget';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { useAuth } from '../../context/AuthContext';

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const { pathname } = useLocation();
  const { profile } = useAuth();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const currentChapter = CHAPTERS.find((c) => c.href === pathname);
  const doneChapters = new Set<string>();
  if (profile?.onboarding_completed) doneChapters.add('01');

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-[var(--primary)] focus:text-white"
      >
        Skip to content
      </a>

      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        doneChapters={doneChapters}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-20 h-14 bg-[var(--surface)]/95 backdrop-blur border-b border-[var(--border)] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs sm:text-sm font-medium text-[var(--text-muted)]">
              {currentChapter
                ? `Chapter ${currentChapter.num} of 09 · ${currentChapter.label}`
                : pathname === '/base-camp'
                ? 'Base Camp · Dashboard'
                : 'CareerOS'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setChatOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white text-xs font-medium hover:bg-[var(--primary-hover)] cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ask CareerOS</span>
            </button>
            <Link
              to="/account"
              aria-label="Account"
              className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <User className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto"
        >
          <ErrorBoundary panelName={currentChapter?.label ?? 'CareerOS'}>
            <Outlet />
            <NextChapterFooter />
          </ErrorBoundary>
        </main>
      </div>

      <AskCareerOSWidget open={chatOpen} onClose={() => setChatOpen(false)} />
    </div>
  );
}
