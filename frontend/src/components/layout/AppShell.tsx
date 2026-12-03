import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#FAF9F6] text-[#111827]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#E5E7EB] px-4 lg:hidden flex items-center justify-between">
          <span className="text-base font-semibold text-[#111827]">NextStep</span>
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-[#4B5563] hover:bg-[#F3F4F6]"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
