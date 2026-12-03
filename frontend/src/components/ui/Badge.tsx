import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'neutral' | 'teal' | 'amber' | 'red';
}

export function Badge({ children, variant = 'neutral' }: BadgeProps) {
  const styles = {
    neutral: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
    teal: 'bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4]',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    red: 'bg-red-50 text-red-700 border-red-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${styles[variant]}`}
    >
      {children}
    </span>
  );
}
