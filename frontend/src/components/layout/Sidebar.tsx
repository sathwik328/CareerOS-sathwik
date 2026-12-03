import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Map,
  BookOpen,
  FolderGit2,
  ShieldCheck,
  Calendar,
  Bot,
  User,
  Award,
  Briefcase,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const NAV_ITEMS = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/roadmap', label: 'My Roadmap', icon: Map },
  { to: '/learn', label: 'Learn & Upskill', icon: BookOpen },
  { to: '/projects', label: 'My Projects', icon: FolderGit2 },
  { to: '/skillproof', label: 'SkillProof', icon: ShieldCheck },
  { to: '/opportunities', label: 'Opportunities', icon: Calendar },
  { to: '/identity', label: 'Professional Identity', icon: Award },
  { to: '/internships', label: 'Internships & Jobs', icon: Briefcase },
  { to: '/agent', label: 'Career Agent', icon: Bot },
  { to: '/profile', label: 'My Profile', icon: User },
];

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { student, logout } = useAuth();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/25 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#E5E7EB] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5E7EB]">
          <div>
            <span className="text-lg font-semibold tracking-tight text-[#111827]">
              NextStep
            </span>
            <p className="text-[11px] text-[#4B5563]">Personal Career Companion</p>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-md text-[#4B5563] hover:bg-[#F3F4F6]"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#CCFBF1]/60 text-[#0F766E]'
                    : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-[#E5E7EB] space-y-3">
          <div className="px-2">
            <p className="text-xs font-medium text-[#111827] truncate">
              {student?.display_name ?? 'Student'}
            </p>
            <p className="text-xs text-[#6B7280]">Demo Session</p>
          </div>
          <button
            onClick={() => void logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#4B5563] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
