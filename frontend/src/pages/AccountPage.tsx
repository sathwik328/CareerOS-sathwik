import { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deleteMyAccount, exportMyData } from '../api/chapters';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { ErrorBanner } from '../components/ui/ErrorBanner';

export function AccountPage() {
  const { student, profile, saveProfile, logout } = useAuth();
  const [displayName, setDisplayName] = useState(student?.display_name ?? '');
  const [weeklyHours, setWeeklyHours] = useState(String(profile?.weekly_hours ?? 7));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMsg(null);
    try {
      await saveProfile({
        display_name: displayName.trim() || 'Student',
        weekly_hours: Number(weeklyHours) || 7,
      });
      setMsg('Account settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const data = await exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'careeros-export.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete your CareerOS account and all saved progress permanently?')) {
      return;
    }
    try {
      await deleteMyAccount();
      await logout();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete account.');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)]">Account & Data Controls</h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Manage your profile, export your data, or delete your account.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {msg && (
        <div className="rounded-lg border border-[var(--success)]/40 bg-[var(--success)]/10 p-3 text-sm text-[var(--success)]">
          {msg}
        </div>
      )}

      <Card>
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Display Name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
          <Input
            label="Weekly Available Hours"
            type="number"
            min={1}
            max={168}
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(e.target.value)}
          />
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text)]">Your Data</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Download a JSON copy of your profile, skills, and projects, or delete your data.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => void handleExport()}>
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </Button>
          <Button variant="danger" size="sm" onClick={() => void handleDelete()}>
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Account</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
