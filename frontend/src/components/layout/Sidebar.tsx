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
  const { student, logout } = useAuth();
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
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[var(--surface)] border-r border-[var(--border)] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--border)]">
          <NavLink to="/base-camp" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="h-7 w-7 rounded-lg bg-[var(--primary)] text-white font-bold text-xs flex items-center justify-center">
              C
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[var(--text)] block leading-none">
                CareerOS
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                9-Chapter Guide
              </span>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Journey Progress Bar */}
        <div className="px-4 py-3 border-b border-[var(--border)] space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)] font-medium">Journey Progress</span>
            <span className="text-[var(--accent)] font-semibold">
              {doneChapters.size} / {CHAPTERS.length}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <NavLink
            to="/base-camp"
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium mb-2 ${
                isActive
                  ? 'bg-[var(--primary)] text-white'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
              }`
            }
          >
            <Compass className="h-4 w-4 shrink-0" />
            <span>Base Camp</span>
          </NavLink>

          <div className="relative pl-4 border-l border-dotted border-[var(--border)] ml-3 space-y-1">
            {CHAPTERS.map((ch) => {
              const isDone = doneChapters.has(ch.num);
              return (
                <NavLink
                  key={ch.href}
                  to={ch.href}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `relative flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--surface-2)] text-[var(--text)] border border-[var(--primary)]/50'
                        : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                    }`
                  }
                >
                  <span
                    className={`absolute -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-[var(--surface)] ${
                      isDone ? 'bg-[var(--success)]' : 'bg-[var(--border)]'
                    }`}
                  />
                  <span className="truncate">
                    <span className="text-[11px] opacity-70 mr-1.5">{ch.num}</span>
                    {ch.label}
                  </span>
                  {isDone && <Check className="h-3.5 w-3.5 text-[var(--success)] shrink-0" />}
                </NavLink>
              );
            })}
          </div>

          <div className="pt-3 mt-3 border-t border-[var(--border)] space-y-1">
            <NavLink
              to="/opportunities"
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-[var(--primary)] text-white'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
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
                `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-[var(--primary)] text-white'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                }`
              }
            >
              <User className="h-4 w-4 shrink-0" />
              <span>Account</span>
            </NavLink>
          </div>
        </nav>

        <div className="p-4 border-t border-[var(--border)] space-y-2">
          <div className="px-1">
            <p className="text-xs font-semibold text-[var(--text)] truncate">
              {student?.display_name ?? 'Student'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {student?.email ?? 'Demo Workspace'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--danger)]/15 hover:text-[var(--danger)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
