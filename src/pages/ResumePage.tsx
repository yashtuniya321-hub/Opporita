import { useState } from 'react';
import { FileText, Plus, Printer, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export function ResumePage() {
  const { resume, updateResume, opportunities, apiHealth, pushToast } = useApp();

  const [targetOppId, setTargetOppId] = useState(opportunities[0]?.id ?? '');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotes, setAiNotes] = useState<{ improvedSummary: string; bulletSuggestions: string[]; tailoringNotes: string[] } | null>(null);

  const targetOpp = opportunities.find((o) => o.id === targetOppId);

  const handleAiSuggestions = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: resume.summary,
          projects: resume.projects,
          skills: resume.skills,
          targetOpportunity: targetOpp ? `${targetOpp.title} (${targetOpp.requiredSkills.join(', ')})` : 'Student Opportunity',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({ title: 'AI Resume Suggestions unavailable', description: data.error, variant: 'warning' });
        return;
      }
      setAiNotes(data.suggestions);
      pushToast({ title: 'Resume phrasing suggestions ready', variant: 'success' });
    } catch {
      pushToast({ title: 'Network error fetching resume suggestions', variant: 'danger' });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" /> Resume Builder &amp; Opportunity Tailoring
          </h1>
          <p className="text-sm text-muted-foreground">
            Build an authentic, clean 1-page resume tailored to target opportunities—never inventing qualifications.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Export PDF (Print)
          </Button>
          <Button size="sm" disabled={aiLoading || !apiHealth.geminiConfigured} onClick={handleAiSuggestions}>
            <Sparkles className="h-4 w-4" /> {aiLoading ? 'Analyzing...' : 'AI Phrasing Review'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Editor Column */}
        <div className="no-print lg:col-span-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Template &amp; Target Opportunity</CardTitle>
              <CardDescription>Choose a layout and align keywords honestly with your target role.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="res-tpl">Template</Label>
                <select
                  id="res-tpl"
                  value={resume.template}
                  onChange={(e) => updateResume({ ...resume, template: e.target.value as typeof resume.template })}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="modern">Modern Minimal</option>
                  <option value="academic">Classic Academic</option>
                  <option value="compact">Technical Compact</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="res-target">Tailor to Opportunity</Label>
                <select
                  id="res-target"
                  value={targetOppId}
                  onChange={(e) => setTargetOppId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  {opportunities.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          {targetOpp && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-4 text-xs space-y-2">
                <div className="font-semibold">Keyword Alignment Check: {targetOpp.title}</div>
                <div className="flex flex-wrap gap-1.5">
                  {targetOpp.requiredSkills.map((skill) => {
                    const covered = resume.skills.some((s) => s.toLowerCase().includes(skill.toLowerCase()));
                    return (
                      <Badge key={skill} variant={covered ? 'success' : 'warning'}>
                        {covered ? '✓' : 'Gap:'} {skill}
                      </Badge>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {aiNotes && (
            <Card className="border-accent/40">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">AI Writing Suggestions (Factual Phrasing Only)</CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-2">
                <div>
                  <strong>Summary Suggestion:</strong> {aiNotes.improvedSummary}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-2 h-6 px-2 text-[11px]"
                    onClick={() => updateResume({ ...resume, summary: aiNotes.improvedSummary })}
                  >
                    Apply
                  </Button>
                </div>
                <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                  {aiNotes.tailoringNotes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Personal &amp; Academic Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  aria-label="Full Name"
                  value={resume.fullName}
                  onChange={(e) => updateResume({ ...resume, fullName: e.target.value })}
                  placeholder="Full Name"
                />
                <Input
                  aria-label="Email"
                  value={resume.email}
                  onChange={(e) => updateResume({ ...resume, email: e.target.value })}
                  placeholder="Email"
                />
                <Input
                  aria-label="Location"
                  value={resume.location}
                  onChange={(e) => updateResume({ ...resume, location: e.target.value })}
                  placeholder="City, State"
                />
                <Input
                  aria-label="Portfolio / GitHub Links"
                  value={resume.links}
                  onChange={(e) => updateResume({ ...resume, links: e.target.value })}
                  placeholder="github.com/username"
                />
              </div>

              <div className="space-y-1">
                <Label>Professional Summary</Label>
                <Textarea
                  rows={3}
                  value={resume.summary}
                  onChange={(e) => updateResume({ ...resume, summary: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label>Skills (comma-separated)</Label>
                <Input
                  value={resume.skills.join(', ')}
                  onChange={(e) =>
                    updateResume({
                      ...resume,
                      skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Projects</CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  updateResume({
                    ...resume,
                    projects: [...resume.projects, { title: 'New Project', techStack: '', description: '' }],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Project
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {resume.projects.map((proj, idx) => (
                <div key={idx} className="rounded-lg border border-border p-3 space-y-2">
                  <div className="flex gap-2">
                    <Input
                      value={proj.title}
                      onChange={(e) => {
                        const next = [...resume.projects];
                        next[idx] = { ...proj, title: e.target.value };
                        updateResume({ ...resume, projects: next });
                      }}
                      placeholder="Project Title"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Remove project"
                      onClick={() =>
                        updateResume({ ...resume, projects: resume.projects.filter((_, i) => i !== idx) })
                      }
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                  <Input
                    value={proj.techStack}
                    onChange={(e) => {
                      const next = [...resume.projects];
                      next[idx] = { ...proj, techStack: e.target.value };
                      updateResume({ ...resume, projects: next });
                    }}
                    placeholder="Tech stack used"
                  />
                  <Textarea
                    rows={2}
                    value={proj.description}
                    onChange={(e) => {
                      const next = [...resume.projects];
                      next[idx] = { ...proj, description: e.target.value };
                      updateResume({ ...resume, projects: next });
                    }}
                    placeholder="Describe what you built and tested"
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Live Resume Preview Column */}
        <div className="lg:col-span-6">
          <div
            className={`print-only-resume rounded-xl border border-border bg-white p-8 text-slate-900 shadow-card space-y-5 ${
              resume.template === 'academic' ? 'font-serif' : 'font-sans'
            }`}
          >
            <div className={resume.template === 'modern' ? 'border-b-2 border-indigo-600 pb-4' : 'border-b border-slate-300 pb-3'}>
              <h2 className="text-2xl font-bold tracking-tight">{resume.fullName || 'Student Name'}</h2>
              <div className="mt-1 text-xs text-slate-600">
                {resume.email} · {resume.phone} · {resume.location}
              </div>
              <div className="text-xs text-indigo-700 mt-0.5">{resume.links}</div>
            </div>

            {resume.summary && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Summary</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-800">{resume.summary}</p>
              </div>
            )}

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Education</h3>
              <div className="mt-1.5 space-y-2">
                {resume.education.map((edu, i) => (
                  <div key={i} className="text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{edu.institution}</span>
                      <span>{edu.period}</span>
                    </div>
                    <div className="text-slate-700">{edu.degree}</div>
                    {edu.details && <div className="text-slate-600">{edu.details}</div>}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Skills</h3>
              <p className="mt-1 text-xs text-slate-800">{resume.skills.join(' · ')}</p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Projects</h3>
              <div className="mt-1.5 space-y-2.5">
                {resume.projects.map((p, i) => (
                  <div key={i} className="text-xs">
                    <div className="font-semibold">
                      {p.title} {p.techStack ? <span className="font-normal text-slate-600">({p.techStack})</span> : null}
                    </div>
                    <p className="text-slate-700 mt-0.5 leading-relaxed">{p.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {resume.certifications.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Certifications &amp; Achievements</h3>
                <ul className="mt-1 list-disc pl-4 text-xs text-slate-700 space-y-0.5">
                  {[...resume.certifications, ...resume.achievements].map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
