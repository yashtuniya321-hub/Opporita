import React, { useState } from 'react';
import { Building2, PlusCircle, ShieldCheck } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { addDaysIso } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { VerificationBadge } from '@/components/shared/StatusBadges';
import type { OpportunityCategory } from '@/types/domain';

export function InstitutionPage() {
  const { opportunities, publishOpportunity, student, applications, roadmaps, demoMode } = useApp();

  const [title, setTitle] = useState('');
  const [orgName, setOrgName] = useState('Pune Partner Engineering Institute');
  const [category, setCategory] = useState<OpportunityCategory>('internship');
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('React, GitHub, TypeScript');
  const [officialUrl, setOfficialUrl] = useState('https://college-partner.example.edu/opportunities');
  const [deadlineDays, setDeadlineDays] = useState(20);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    const skills = skillsText.split(',').map((s) => s.trim()).filter(Boolean);
    await publishOpportunity({
      title,
      organizationName: orgName,
      category,
      description,
      eligibilitySummary: 'Open to consented undergraduate cohort.',
      location: 'Hybrid',
      mode: 'hybrid',
      compensationText: 'Stipend / Certificate',
      compensationAmount: 0,
      applicationFee: 0,
      isFreeToApply: true,
      deadline: addDaysIso(deadlineDays),
      officialUrl,
      contactEmail: 'placement@college-partner.example.edu',
      applicationInstructions: 'Apply through the verified campus notice portal.',
      requiredDocuments: ['1-Page Resume (PDF)'],
      requiredSkills: skills,
      requirements: skills.map((sk, idx) => ({
        id: `inst-req-${idx}`,
        requirementType: 'skill',
        requirementKey: 'Skill',
        requirementValue: sk,
        isMandatory: true,
        isFixableBeforeDeadline: true,
        estimatedPrepHours: 6,
      })),
    });
    setTitle('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Building2 className="h-6 w-6 text-primary" /> Institution Partner Portal
        </h1>
        <p className="text-sm text-muted-foreground">
          Submit opportunities for authorized verification and review anonymized outcomes from consented students.
        </p>
      </div>

      {/* Anonymized Cohort Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Consented Participating Students</CardDescription>
            <CardTitle className="text-2xl">{student.underservedRegionConsent ? 1 : 0}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {demoMode ? 'Demo sample cohort (consent-verified)' : 'Live consented students'}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Anonymized Active Roadmaps</CardDescription>
            <CardTitle className="text-2xl">{roadmaps.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">Skill gap readiness in progress</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Tracked Applications</CardDescription>
            <CardTitle className="text-2xl">{applications.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">No private student notes exposed</CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PlusCircle className="h-4 w-4 text-primary" /> Submit Opportunity (Verification Queue)
            </CardTitle>
            <CardDescription>
              All institutional submissions enter as &ldquo;Pending Verification&rdquo; until reviewed by an administrator.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePublish} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="inst-title">Opportunity Title</Label>
                <Input
                  id="inst-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Regional Accessibility App Fellowship"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="inst-org">Institution / Organization</Label>
                  <Input id="inst-org" required value={orgName} onChange={(e) => setOrgName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="inst-cat">Category</Label>
                  <select
                    id="inst-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as OpportunityCategory)}
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                  >
                    <option value="internship">Internship</option>
                    <option value="scholarship">Scholarship</option>
                    <option value="hackathon">Hackathon</option>
                    <option value="fellowship">Fellowship</option>
                    <option value="free_course">Free Course</option>
                    <option value="student_program">Student Program</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="inst-desc">Description</Label>
                <Textarea
                  id="inst-desc"
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Clear eligibility, scope, and student benefits..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="inst-skills">Required Skills</Label>
                  <Input id="inst-skills" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="inst-days">Days Until Deadline</Label>
                  <Input
                    id="inst-days"
                    type="number"
                    min={1}
                    max={180}
                    value={deadlineDays}
                    onChange={(e) => setDeadlineDays(Number(e.target.value))}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="inst-url">Official URL</Label>
                <Input id="inst-url" type="url" required value={officialUrl} onChange={(e) => setOfficialUrl(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">
                Submit for Admin Verification
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-accent" /> Published Listings &amp; Verification State
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 max-h-[440px] overflow-y-auto">
            {opportunities.slice(0, 8).map((opp) => (
              <div key={opp.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                <div className="min-w-0 pr-2">
                  <div className="font-semibold truncate">{opp.title}</div>
                  <div className="text-muted-foreground">{opp.organizationName}</div>
                </div>
                <VerificationBadge status={opp.verificationStatus} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
