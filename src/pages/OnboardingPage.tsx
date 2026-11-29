import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Switch } from '@/components/ui/radix';
import { Progress as ProgressBar } from '@/components/ui/progress';
import type { OpportunityCategory, StudentProfile, SupportedLanguage } from '@/types/domain';

const SUGGESTED_SKILLS = [
  'HTML',
  'CSS',
  'JavaScript',
  'TypeScript',
  'React',
  'GitHub',
  'Python',
  'SQL',
  'Tailwind CSS',
  'Node.js',
  'Data Structures & Algorithms',
  'Figma UI Design',
  'Technical Writing & Documentation',
];

const CATEGORY_OPTIONS: Array<{ value: OpportunityCategory; label: string }> = [
  { value: 'internship', label: 'Internships' },
  { value: 'scholarship', label: 'Scholarships' },
  { value: 'hackathon', label: 'Hackathons' },
  { value: 'competition', label: 'Competitions' },
  { value: 'fellowship', label: 'Fellowships' },
  { value: 'mentorship', label: 'Mentorship' },
  { value: 'free_course', label: 'Free Courses' },
  { value: 'apprenticeship', label: 'Apprenticeships' },
  { value: 'student_program', label: 'Student Programs' },
];

export function OnboardingPage() {
  const { student, updateStudentProfile, setLanguage } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<StudentProfile>(student);
  const [customSkill, setCustomSkill] = useState('');

  const totalSteps = 4;

  const toggleSkill = (skill: string) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill) ? prev.skills.filter((s) => s !== skill) : [...prev.skills, skill],
    }));
  };

  const toggleCategory = (cat: OpportunityCategory) => {
    setForm((prev) => ({
      ...prev,
      preferredCategories: prev.preferredCategories.includes(cat)
        ? prev.preferredCategories.filter((c) => c !== cat)
        : [...prev.preferredCategories, cat],
    }));
  };

  const handleFinish = async () => {
    await updateStudentProfile({
      ...form,
      onboardingCompleted: true,
    });
    setLanguage(form.preferredLanguage);
    navigate('/dashboard');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>Student Profile Onboarding</span>
          <span>Step {step} of {totalSteps}</span>
        </div>
        <ProgressBar value={(step / totalSteps) * 100} ariaLabel="Onboarding progress" />
      </div>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>
            {step === 1 && 'Academic Background & Location'}
            {step === 2 && 'Current Skills & Readiness'}
            {step === 3 && 'Opportunity Preferences & Language'}
            {step === 4 && 'Study Time & Consent Controls'}
          </CardTitle>
          <CardDescription>
            We collect only what is needed to run accurate eligibility checks and realistic preparation plans.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ob-name">Full Name</Label>
                <Input
                  id="ob-name"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Your full name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-level">Education Level</Label>
                <select
                  id="ob-level"
                  value={form.educationLevel}
                  onChange={(e) => setForm({ ...form, educationLevel: e.target.value as StudentProfile['educationLevel'] })}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="high_school">High School (10+2)</option>
                  <option value="diploma">Diploma / Polytechnic</option>
                  <option value="undergraduate">Undergraduate</option>
                  <option value="postgraduate">Postgraduate</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-course">Course / Major</Label>
                <Input
                  id="ob-course"
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                  placeholder="e.g. B.Tech Computer Science"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-year">Academic Year</Label>
                <Input
                  id="ob-year"
                  type="number"
                  min={1}
                  max={6}
                  value={form.academicYear ?? 1}
                  onChange={(e) => setForm({ ...form, academicYear: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-grad">Expected Graduation Year</Label>
                <Input
                  id="ob-grad"
                  type="number"
                  min={2025}
                  max={2035}
                  value={form.graduationYear ?? 2029}
                  onChange={(e) => setForm({ ...form, graduationYear: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-state">State / Broad Region</Label>
                <Input
                  id="ob-state"
                  value={form.locationState}
                  onChange={(e) => setForm({ ...form, locationState: e.target.value })}
                  placeholder="e.g. Maharashtra"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-region">City / Tier Type (Broad)</Label>
                <Input
                  id="ob-region"
                  value={form.locationRegion}
                  onChange={(e) => setForm({ ...form, locationRegion: e.target.value })}
                  placeholder="e.g. Tier-2 City / Pune"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <Label>Select Skills You Currently Know</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SUGGESTED_SKILLS.map((skill) => {
                    const active = form.skills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-primary bg-primary text-white'
                            : 'border-border bg-card hover:bg-muted'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {skill}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex gap-2">
                <Input
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  placeholder="Add another skill (e.g. Canva, Excel)"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (customSkill.trim()) {
                      toggleSkill(customSkill.trim());
                      setCustomSkill('');
                    }
                  }}
                >
                  Add
                </Button>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-gpa">Current CGPA / Percentage (optional, out of 10)</Label>
                <Input
                  id="ob-gpa"
                  type="number"
                  step="0.1"
                  value={form.gpa ?? ''}
                  onChange={(e) => setForm({ ...form, gpa: e.target.value ? Number(e.target.value) : null })}
                  placeholder="e.g. 8.4"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <Label>Preferred Opportunity Categories</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {CATEGORY_OPTIONS.map((cat) => {
                    const active = form.preferredCategories.includes(cat.value);
                    return (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => toggleCategory(cat.value)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          active ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card hover:bg-muted'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-interests">Career Interests (comma-separated)</Label>
                <Input
                  id="ob-interests"
                  value={form.careerInterests.join(', ')}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      careerInterests: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Frontend Engineering, Civic Tech, Scholarships"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-lang">Preferred Language</Label>
                <select
                  id="ob-lang"
                  value={form.preferredLanguage}
                  onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value as SupportedLanguage })}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="mr">मराठी (Marathi)</option>
                </select>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="ob-study">Available Learning Time Per Day: {form.dailyStudyMinutes} mins</Label>
                <input
                  id="ob-study"
                  type="range"
                  min={30}
                  max={240}
                  step={15}
                  value={form.dailyStudyMinutes}
                  onChange={(e) => setForm({ ...form, dailyStudyMinutes: Number(e.target.value) })}
                  className="w-full accent-primary"
                />
              </div>

              <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-accent" />
                      Optional Scholarship Eligibility Consent
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Share broad financial-need category only to surface relevant merit-cum-means scholarships. Revocable anytime.
                    </p>
                  </div>
                  <Switch
                    checked={form.scholarshipConsentGiven}
                    onCheckedChange={(checked) => setForm({ ...form, scholarshipConsentGiven: checked })}
                    aria-label="Consent to optional scholarship criteria"
                  />
                </div>
                {form.scholarshipConsentGiven && (
                  <div className="space-y-1.5 pt-1">
                    <Label htmlFor="ob-tier">Optional Need Tier (never shared publicly)</Label>
                    <Input
                      id="ob-tier"
                      value={form.scholarshipFinancialTier ?? ''}
                      onChange={(e) => setForm({ ...form, scholarshipFinancialTier: e.target.value })}
                      placeholder="e.g. Merit-cum-Means / First-Gen Scholar"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-border bg-muted/40 p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">Anonymized Regional Impact Consent</div>
                  <p className="text-xs text-muted-foreground">
                    Allow your broad region/state to be counted anonymously in social impact dashboards.
                  </p>
                </div>
                <Switch
                  checked={form.underservedRegionConsent}
                  onCheckedChange={(checked) => setForm({ ...form, underservedRegionConsent: checked })}
                  aria-label="Consent to anonymized regional impact tracking"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>

            {step < totalSteps ? (
              <Button type="button" onClick={() => setStep((s) => Math.min(totalSteps, s + 1))}>
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" variant="accent" onClick={handleFinish}>
                <CheckCircle2 className="h-4 w-4" /> Save &amp; Open Dashboard
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
