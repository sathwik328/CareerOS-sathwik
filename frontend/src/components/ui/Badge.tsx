import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'neutral' | 'teal' | 'amber' | 'red';
}

export function Badge({ children, variant = 'neutral' }: BadgeProps) {
  const styles = {
    neutral: 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]',
    teal: 'bg-[var(--accent)]/15 text-[var(--accent)] border-[var(--accent)]/30',
    amber: 'bg-[var(--warning)]/15 text-[var(--warning)] border-[var(--warning)]/30',
    red: 'bg-[var(--danger)]/15 text-[var(--danger)] border-[var(--danger)]/30',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${styles[variant]}`}
    >
      {children}
    </span>
  );
}
