import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileWarning,
  GitBranch,
  HelpCircle,
  Lightbulb,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { analyzeOpportunityEligibility, generatePreparationRoadmap } from '@/lib/engines/reverseOpportunityEngine';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EligibilityBadge } from '@/components/shared/StatusBadges';

export function ReverseEnginePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { opportunities, student, createRoadmapForOpportunity, createApplicationFromOpportunity } = useApp();

  const initialId = searchParams.get('opp') || opportunities[0]?.id || '';
  const [selectedId, setSelectedId] = useState(initialId);
  const [customDailyMinutes, setCustomDailyMinutes] = useState(student.dailyStudyMinutes);

  const selectedOpp = opportunities.find((o) => o.id === selectedId) ?? opportunities[0];

  const analysis = useMemo(() => {
    if (!selectedOpp) return null;
    return analyzeOpportunityEligibility({ ...student, dailyStudyMinutes: customDailyMinutes }, selectedOpp);
  }, [selectedOpp, student, customDailyMinutes]);

  const previewRoadmap = useMemo(() => {
    if (!selectedOpp || !analysis || analysis.classification === 'ineligible') return null;
    return generatePreparationRoadmap(student, selectedOpp, analysis, customDailyMinutes);
  }, [selectedOpp, analysis, student, customDailyMinutes]);

  if (!selectedOpp || !analysis) {
    return <p className="text-sm text-muted-foreground">No opportunities available to analyze.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="teal" className="mb-1">Signature Innovation</Badge>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <GitBranch className="h-6 w-6 text-primary" /> Reverse Opportunity Engine
          </h1>
          <p className="text-sm text-muted-foreground">
            Deterministically separates fixed restrictions from learnable gaps—and checks whether preparation fits before the deadline.
          </p>
        </div>

        <div className="w-full sm:w-80">
          <label htmlFor="reverse-opp-select" className="block text-xs font-medium text-muted-foreground mb-1">
            Select Opportunity to Reverse-Analyze
          </label>
          <select
            id="reverse-opp-select"
            value={selectedOpp.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
          >
            {opportunities.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Banner */}
      <Card className="border-primary/25 shadow-card">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs text-muted-foreground">{selectedOpp.organizationName}</div>
              <CardTitle className="text-xl">{selectedOpp.title}</CardTitle>
            </div>
            <EligibilityBadge classification={analysis.classification} />
          </div>
        </CardHeader>
        <CardContent className="pt-5 space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-lg bg-muted/60 p-3">
              <div className="text-[11px] text-muted-foreground">Required Skill Match</div>
              <div className="text-2xl font-bold text-primary">{analysis.skillMatchPercent}%</div>
            </div>
            <div className="rounded-lg bg-muted/60 p-3">
              <div className="text-[11px] text-muted-foreground">Remaining Window</div>
              <div className="text-2xl font-bold">
                {analysis.remainingDays !== null ? `${analysis.remainingDays}d` : 'Rolling'}
              </div>
            </div>
            <div className="rounded-lg bg-muted/60 p-3">
              <div className="text-[11px] text-muted-foreground">Est. Prep Needed</div>
              <div className="text-2xl font-bold text-accent">~{analysis.estimatedPrepHours}h</div>
            </div>
            <div className="rounded-lg bg-muted/60 p-3">
              <div className="text-[11px] text-muted-foreground">Available Study Hrs</div>
              <div className="text-2xl font-bold">
                {analysis.availableHoursBeforeDeadline !== null ? `${analysis.availableHoursBeforeDeadline}h` : 'Flexible'}
              </div>
            </div>
            <div className="rounded-lg bg-muted/60 p-3 col-span-2 sm:col-span-1">
              <div className="text-[11px] text-muted-foreground">Feasibility</div>
              <div className="text-sm font-bold pt-1">
                {analysis.fixedRestrictions.length > 0
                  ? 'Blocked by Fixed Rule'
                  : analysis.isAchievableBeforeDeadline
                  ? 'Achievable in Time'
                  : 'Tight Schedule'}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm">
            <div className="font-semibold mb-1">Deterministic Eligibility Verdict</div>
            <p className="text-muted-foreground leading-relaxed">{analysis.explanation}</p>
            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              {analysis.cautionNotice}
            </p>
          </div>

          {/* 5-Bucket Requirement Decomposition */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900 dark:bg-[#0F172A]/30">
              <div className="flex items-center gap-2 font-semibold text-sm text-[#1E40AF] dark:text-[#93C5FD] mb-2">
                <CheckCircle2 className="h-4 w-4" /> Requirements Satisfied ({analysis.satisfied.length})
              </div>
              <ul className="space-y-1.5 text-xs">
                {analysis.satisfied.length === 0 ? (
                  <li className="text-muted-foreground">None matched yet.</li>
                ) : (
                  analysis.satisfied.map((item, i) => (
                    <li key={i}>• <strong>{item.label}</strong> — {item.detail}</li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900 dark:bg-[#0F172A]/30">
              <div className="flex items-center gap-2 font-semibold text-sm text-[#1D4ED8] dark:text-[#93C5FD] mb-2">
                <Clock className="h-4 w-4" /> Learnable Skill Gaps ({analysis.learnableSkillGaps.length})
              </div>
              <ul className="space-y-1.5 text-xs">
                {analysis.learnableSkillGaps.length === 0 ? (
                  <li className="text-muted-foreground">No skill gaps detected.</li>
                ) : (
                  analysis.learnableSkillGaps.map((g, i) => (
                    <li key={i}>• <strong>{g.label}</strong> (~{g.estimatedPrepHours} hrs)</li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
              <div className="flex items-center gap-2 font-semibold text-sm text-amber-800 dark:text-amber-300 mb-2">
                <FileWarning className="h-4 w-4" /> Missing Documents ({analysis.missingDocuments.length})
              </div>
              <ul className="space-y-1.5 text-xs">
                {analysis.missingDocuments.length === 0 ? (
                  <li className="text-muted-foreground">All listed documents ready or none required.</li>
                ) : (
                  analysis.missingDocuments.map((d, i) => (
                    <li key={i}>• <strong>{d.label}</strong> — {d.detail}</li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50/50 p-4 dark:border-red-900 dark:bg-red-950/30">
              <div className="flex items-center gap-2 font-semibold text-sm text-red-800 dark:text-red-300 mb-2">
                <XCircle className="h-4 w-4" /> Fixed Eligibility Restrictions ({analysis.fixedRestrictions.length})
              </div>
              <ul className="space-y-1.5 text-xs">
                {analysis.fixedRestrictions.length === 0 ? (
                  <li className="text-muted-foreground">No fixed eligibility restrictions violated.</li>
                ) : (
                  analysis.fixedRestrictions.map((f, i) => (
                    <li key={i}>• <strong>{f.label}</strong> — {f.detail}</li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-muted/40 p-4 md:col-span-2">
              <div className="flex items-center gap-2 font-semibold text-sm mb-2">
                <HelpCircle className="h-4 w-4 text-amber-600" /> Unknown / Unverified Requirements ({analysis.unknownRequirements.length})
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {analysis.unknownRequirements.length === 0 ? (
                  <li>All listed criteria were evaluable against your profile.</li>
                ) : (
                  analysis.unknownRequirements.map((u, i) => (
                    <li key={i}>• <strong>{u.label}</strong> — {u.detail}</li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Either explain fixed restriction OR show deadline-aware roadmap preview */}
      {analysis.fixedRestrictions.length > 0 ? (
        <Card className="border-red-300 dark:border-red-900">
          <CardHeader>
            <CardTitle className="text-base text-red-700 dark:text-red-300">
              Roadmap Disabled Due to Fixed Restriction
            </CardTitle>
            <CardDescription>
              PathBridge will not generate a misleading preparation plan when an unchangeable constraint applies.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm space-y-3">
            <p>
              <strong>Restriction:</strong> {analysis.fixedRestrictions[0].detail}
            </p>
            <Button variant="outline" onClick={() => navigate('/opportunities')}>
              Explore Eligible Alternatives <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      ) : (
        previewRoadmap && (
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-accent" />
                  Personalized Deadline-Aware Preparation Preview
                </CardTitle>
                <CardDescription>
                  Adjust your daily study commitment to see how tasks fit before the deadline.
                </CardDescription>
              </div>
              <div className="flex items-center gap-3">
                <label htmlFor="daily-mins-slider" className="text-xs font-medium whitespace-nowrap">
                  {customDailyMinutes} mins/day
                </label>
                <input
                  id="daily-mins-slider"
                  type="range"
                  min={30}
                  max={240}
                  step={15}
                  value={customDailyMinutes}
                  onChange={(e) => setCustomDailyMinutes(Number(e.target.value))}
                  className="accent-primary"
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Recommended Practical Mini-Project
                </div>
                <div className="mt-1 font-semibold">{previewRoadmap.miniProject.title}</div>
                <p className="mt-1 text-xs text-muted-foreground">{previewRoadmap.miniProject.description}</p>
                <ul className="mt-2 space-y-1 text-xs">
                  {previewRoadmap.miniProject.deliverables.map((d) => (
                    <li key={d}>✓ {d}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <div className="text-sm font-semibold">Daily Schedule &amp; Application Checklist ({previewRoadmap.tasks.length} steps)</div>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {previewRoadmap.tasks.map((task) => (
                    <div key={task.id} className="rounded-lg border border-border p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline">Day {task.dayNumber} · Week {task.weekNumber}</Badge>
                        <span className="text-muted-foreground">{task.estimatedMinutes} mins</span>
                      </div>
                      <div className="font-semibold text-sm">{task.title}</div>
                      <p className="text-muted-foreground">{task.description}</p>
                      {task.resourceUrl && (
                        <a
                          href={task.resourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block text-primary hover:underline"
                        >
                          Resource: {task.resourceTitle}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                <span className="text-xs text-muted-foreground">{previewRoadmap.disclaimer}</span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      await createApplicationFromOpportunity(selectedOpp, 'preparing');
                      navigate('/applications');
                    }}
                  >
                    Save to Tracker
                  </Button>
                  <Button
                    onClick={async () => {
                      const saved = await createRoadmapForOpportunity(selectedOpp, customDailyMinutes);
                      if (saved) navigate('/roadmaps');
                    }}
                  >
                    <Sparkles className="h-4 w-4" /> Save &amp; Start Roadmap
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )
      )}
    </div>
  );
}
