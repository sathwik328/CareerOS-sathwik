import { Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Loading NextStep...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#4B5563]">
      <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
      <span>{label}</span>
    </div>
  );
}
