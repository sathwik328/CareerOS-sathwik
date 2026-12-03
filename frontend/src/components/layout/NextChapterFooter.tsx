import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CHAPTERS } from '../../config/chapters';

export function NextChapterFooter() {
  const { pathname } = useLocation();
  const idx = CHAPTERS.findIndex((c) => c.href === pathname);
  if (idx === -1) return null;

  const next = CHAPTERS[idx + 1];
  if (!next) {
    return (
      <div className="mt-10 pt-5 border-t border-[var(--border)] flex items-center justify-between text-sm">
        <span className="text-[var(--text-muted)]">All 9 chapters explored.</span>
        <Link
          to="/base-camp"
          className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)] hover:underline"
        >
          <span>Return to Base Camp</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-10 pt-5 border-t border-[var(--border)] flex items-center justify-between text-sm">
      <div>
        <span className="text-xs text-[var(--text-muted)] block">
          Next Chapter ({next.num} of 09)
        </span>
        <span className="font-semibold text-[var(--text)]">
          {next.label} — {next.question}
        </span>
      </div>
      <Link
        to={next.href}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--primary)] text-white text-xs sm:text-sm font-medium hover:bg-[var(--primary-hover)]"
      >
        <span>Continue</span>
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
