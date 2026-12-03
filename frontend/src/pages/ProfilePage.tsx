import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { Badge } from '../components/ui/Badge';

export function ProfilePage() {
  const { student, profile, saveProfile } = useAuth();
  const [displayName, setDisplayName] = useState(student?.display_name ?? '');
  const [educationLevel, setEducationLevel] = useState(profile?.education_level ?? '');
  const [academicYear, setAcademicYear] = useState(profile?.academic_year ?? '');
  const [branch, setBranch] = useState(profile?.branch ?? '');
  const [weeklyHours, setWeeklyHours] = useState(
    profile?.weekly_hours !== null && profile?.weekly_hours !== undefined
      ? String(profile.weekly_hours)
      : ''
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);

    try {
      const parsedHours = weeklyHours.trim() === '' ? null : Number(weeklyHours);
      if (parsedHours !== null && (Number.isNaN(parsedHours) || parsedHours < 0 || parsedHours > 168)) {
        setError('Weekly hours must be between 0 and 168.');
        setSaving(false);
        return;
      }

      await saveProfile({
        display_name: displayName.trim() || 'Student',
        education_level: educationLevel.trim() || null,
        academic_year: academicYear.trim() || null,
        branch: branch.trim() || null,
        weekly_hours: parsedHours,
      });
      setSavedMsg('Profile saved to database.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">My Profile</h1>
        <p className="text-sm text-[#4B5563] mt-1">
          Manage your student identity, education details, and weekly availability.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {savedMsg && (
        <div className="rounded-lg border border-[#99F6E4] bg-[#CCFBF1]/50 p-3 text-sm text-[#0F766E]">
          {savedMsg}
        </div>
      )}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Display Name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Education Level"
              placeholder="e.g. B.Tech"
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value)}
            />
            <Input
              label="Academic Year"
              placeholder="e.g. 1st Year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Branch / Stream"
              placeholder="e.g. Computer Science Engineering"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
            />
            <Input
              label="Weekly Available Hours"
              type="number"
              min={0}
              max={168}
              placeholder="e.g. 7"
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
            />
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <h2 className="text-sm font-semibold text-[#111827] mb-3">
          Recorded Skills & Interests
        </h2>
        <div className="space-y-3 text-sm">
          <div>
            <span className="text-[#4B5563] block mb-1.5">Career Interests:</span>
            {profile?.career_interests.length ? (
              <div className="flex flex-wrap gap-1.5">
                {profile.career_interests.map((item) => (
                  <Badge key={item} variant="teal">
                    {item}
                  </Badge>
                ))}
              </div>
            ) : (
              <span className="text-[#6B7280]">None recorded yet.</span>
            )}
          </div>
          <div>
            <span className="text-[#4B5563] block mb-1.5">Known Skills:</span>
            {profile?.known_skills.length ? (
              <div className="flex flex-wrap gap-1.5">
                {profile.known_skills.map((skill) => (
                  <Badge key={skill}>{skill}</Badge>
                ))}
              </div>
            ) : (
              <span className="text-[#6B7280]">None recorded yet.</span>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
