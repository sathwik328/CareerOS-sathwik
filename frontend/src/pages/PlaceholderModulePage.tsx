import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';

export function PlaceholderModulePage({
  title,
  phase,
  description,
}: {
  title: string;
  phase: string;
  description: string;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">{title}</h1>
        <p className="text-sm text-[#4B5563] mt-1">{description}</p>
      </div>
      <Card>
        <EmptyState
          title={`${title} — Scheduled for ${phase}`}
          description="This module is part of the CareerOS architecture and will be connected to your persisted student state in an upcoming phase."
        />
      </Card>
    </div>
  );
}
