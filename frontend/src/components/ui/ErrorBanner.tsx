import { AlertCircle } from 'lucide-react';

export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-3.5 text-sm text-[var(--text)]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-[var(--danger)]" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-medium text-[var(--danger)] hover:underline cursor-pointer"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
