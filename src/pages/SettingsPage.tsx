import React, { useState } from 'react';
import { Save, Settings, ShieldAlert, Trash2 } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Switch } from '@/components/ui/radix';
import type { StudentProfile } from '@/types/domain';

export function SettingsPage() {
  const {
    student,
    updateStudentProfile,
    deleteStudentAccountData,
    darkMode,
    setDarkMode,
    highContrast,
    setHighContrast,
    lowBandwidth,
    setLowBandwidth,
    demoMode,
  } = useApp();

  const [form, setForm] = useState<StudentProfile>(student);
  const [skillsCsv, setSkillsCsv] = useState(student.skills.join(', '));
  const [docsCsv, setDocsCsv] = useState(student.documentsOwned.join(', '));
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateStudentProfile({
      ...form,
      skills: skillsCsv.split(',').map((s) => s.trim()).filter(Boolean),
      documentsOwned: docsCsv.split(',').map((s) => s.trim()).filter(Boolean),
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Settings className="h-6 w-6 text-primary" /> Profile, Privacy &amp; Accessibility Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Edit your academic details, manage skills, control optional consents, or clear your personal information.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Student Profile &amp; Skills</CardTitle>
            <CardDescription>Changes immediately recalculate eligibility across all opportunities.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="set-name">Full Name</Label>
              <Input
                id="set-name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="set-course">Course / Major</Label>
              <Input
                id="set-course"
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="set-year">Academic Year</Label>
              <Input
                id="set-year"
                type="number"
                min={1}
                max={6}
                value={form.academicYear ?? 1}
                onChange={(e) => setForm({ ...form, academicYear: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="set-grad">Graduation Year</Label>
              <Input
                id="set-grad"
                type="number"
                min={2025}
                max={2035}
                value={form.graduationYear ?? 2029}
                onChange={(e) => setForm({ ...form, graduationYear: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="set-state">State</Label>
              <Input
                id="set-state"
                value={form.locationState}
                onChange={(e) => setForm({ ...form, locationState: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="set-study">Daily Study Time (minutes)</Label>
              <Input
                id="set-study"
                type="number"
                min={20}
                max={480}
                value={form.dailyStudyMinutes}
                onChange={(e) => setForm({ ...form, dailyStudyMinutes: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="set-skills">Current Skills (comma-separated)</Label>
              <Input
                id="set-skills"
                value={skillsCsv}
                onChange={(e) => setSkillsCsv(e.target.value)}
                placeholder="HTML, CSS, JavaScript"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="set-docs">Documents Ready (comma-separated)</Label>
              <Input
                id="set-docs"
                value={docsCsv}
                onChange={(e) => setDocsCsv(e.target.value)}
                placeholder="College Bonafide Certificate, Student ID Card"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Consent &amp; Inclusion Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">Scholarship Need-Tier Consent</div>
                <div className="text-xs text-muted-foreground">Optional financial tier used solely for merit-cum-means matching.</div>
              </div>
              <Switch
                checked={form.scholarshipConsentGiven}
                onCheckedChange={(v) => setForm({ ...form, scholarshipConsentGiven: v })}
                aria-label="Scholarship eligibility consent"
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">Anonymized Regional Impact Consent</div>
                <div className="text-xs text-muted-foreground">Allow broad state aggregation in social impact metrics.</div>
              </div>
              <Switch
                checked={form.underservedRegionConsent}
                onCheckedChange={(v) => setForm({ ...form, underservedRegionConsent: v })}
                aria-label="Regional impact consent"
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">Dark Mode</div>
                <div className="text-xs text-muted-foreground">Reduce eye strain in low-light study environments.</div>
              </div>
              <Switch checked={darkMode} onCheckedChange={setDarkMode} aria-label="Dark mode" />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">High-Contrast Mode</div>
                <div className="text-xs text-muted-foreground">Maximum foreground/border contrast for readability.</div>
              </div>
              <Switch checked={highContrast} onCheckedChange={setHighContrast} aria-label="High contrast mode" />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">Low-Bandwidth Mode</div>
                <div className="text-xs text-muted-foreground">Disables decorative animations for faster performance on 2G/3G connections.</div>
              </div>
              <Switch checked={lowBandwidth} onCheckedChange={setLowBandwidth} aria-label="Low bandwidth mode" />
            </div>

            <Button type="submit">
              <Save className="h-4 w-4" /> Save Changes
            </Button>
          </CardContent>
        </Card>
      </form>

      <Card className="border-red-300 dark:border-red-900">
        <CardHeader>
          <CardTitle className="text-base text-red-700 dark:text-red-300 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" /> Delete / Reset Personal Information
          </CardTitle>
          <CardDescription>
            {demoMode
              ? 'Resets your local Demo Mode workspace back to initial state.'
              : 'Clears your saved student profile, applications, roadmaps, and consent records from Supabase.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!confirmClear ? (
            <Button variant="destructive" size="sm" onClick={() => setConfirmClear(true)}>
              <Trash2 className="h-4 w-4" /> {demoMode ? 'Reset Demo Data' : 'Clear My Student Data'}
            </Button>
          ) : (
            <div className="flex items-center gap-3">
              <Button
                variant="destructive"
                size="sm"
                onClick={async () => {
                  await deleteStudentAccountData();
                  setConfirmClear(false);
                }}
              >
                Confirm Delete / Reset
              </Button>
              <Button variant="outline" size="sm" onClick={() => setConfirmClear(false)}>
                Cancel
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
