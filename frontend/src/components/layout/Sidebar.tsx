import { NavLink } from 'react-router-dom';
import { Check, Compass, Calendar, User, LogOut, X } from 'lucide-react';
import { CHAPTERS } from '../../config/chapters';
import { useAuth } from '../../context/AuthContext';

export function Sidebar({
  open,
  onClose,
  doneChapters,
}: {
  open: boolean;
  onClose: () => void;
  doneChapters: Set<string>;
}) {
  const { student, profile, logout } = useAuth();
  const pct = Math.round((doneChapters.size / CHAPTERS.length) * 100);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        aria-label="Your route"
        className={`fixed inset-y-0 left-0 z-40 w-[268px] bg-[var(--bg)] border-r border-[var(--border)] px-4 py-5 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between mb-4 lg:hidden">
          <span className="font-bold text-base">CareerOS</span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[var(--muted)]"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Profile summary card (.me) */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-3.5 mb-4">
          <strong className="block text-sm font-bold truncate">
            {student?.display_name ?? 'Student'}
          </strong>
          <span className="text-xs text-[var(--muted)] block truncate">
            {profile?.education_level ?? 'Complete onboarding'}
          </span>
          <div className="font-mono-label flex justify-between mt-3">
            <span>Journey progress</span>
            <span>{pct}%</span>
          </div>
          <div
            className="h-1.5 rounded-full bg-[var(--surface-2)] mt-1.5 overflow-hidden"
            role="progressbar"
            aria-label="Journey progress"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-[var(--warm)] transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <p className="font-mono-label px-1 mb-2">Your route</p>

        <nav className="flex-1 overflow-y-auto space-y-1">
          <NavLink
            to="/base-camp"
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium mb-2 ${
                isActive
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]'
              }`
            }
          >
            <Compass className="h-4 w-4 shrink-0" />
            <span>Base Camp</span>
          </NavLink>

          <ol className="relative space-y-1">
            <div className="absolute left-[13px] top-3.5 bottom-3.5 border-l-2 border-dotted border-[var(--border)]" />
            {CHAPTERS.map((ch) => {
              const isDone = doneChapters.has(ch.num);
              return (
                <li key={ch.href}>
                  <NavLink
                    to={ch.href}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `relative flex items-center gap-2.5 p-1.5 rounded-xl text-sm transition-colors ${
                        isActive
                          ? 'bg-[var(--surface)] text-[var(--text)] font-semibold'
                          : 'text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]'
                      }`
                    }
                  >
                    <span
                      className={`relative z-10 w-[26px] h-[26px] rounded-full border-2 grid place-items-center text-[10px] font-mono shrink-0 ${
                        isDone
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--on-primary)]'
                          : 'bg-[var(--bg)] border-[var(--border)]'
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : ch.num}
                    </span>
                    <span className="truncate">{ch.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ol>

          <div className="pt-3 mt-3 border-t border-[var(--border)] space-y-1">
            <NavLink
              to="/opportunities"
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium ${
                  isActive
                    ? 'bg-[var(--surface)] text-[var(--text)]'
                    : 'text-[var(--muted)] hover:bg-[var(--surface)]'
                }`
              }
            >
              <Calendar className="h-4 w-4 shrink-0" />
              <span>Opportunities</span>
            </NavLink>
            <NavLink
              to="/account"
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium ${
                  isActive
                    ? 'bg-[var(--surface)] text-[var(--text)]'
                    : 'text-[var(--muted)] hover:bg-[var(--surface)]'
                }`
              }
            >
              <User className="h-4 w-4 shrink-0" />
              <span>Account</span>
            </NavLink>
          </div>
        </nav>

        <button
          type="button"
          onClick={() => void logout()}
          className="mt-3 w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[var(--muted)] hover:bg-[var(--danger)]/15 hover:text-[var(--danger)] cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </aside>
    </>
  );
}
