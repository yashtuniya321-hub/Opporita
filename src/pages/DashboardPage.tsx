import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  GitBranch,
  KanbanSquare,
  ScanLine,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { t } from '@/lib/i18n';
import { daysUntilDeadline, formatDeadline } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EligibilityBadge, VerificationBadge } from '@/components/shared/StatusBadges';
import { OpportunityJourney } from '@/components/shared/OpportunityJourney';
import { AnimatedCounter, ProgressRing, TiltCard } from '@/components/fx/InteractiveFX';

export function DashboardPage() {
  const {
    language,
    student,
    opportunities,
    eligibilityMap,
    savedOpportunityIds,
    applications,
    roadmaps,
    notifications,
    demoMode,
  } = useApp();
  const navigate = useNavigate();

  // Compute real profile completion %
  const completionChecks = [
    Boolean(student.fullName.trim()),
    Boolean(student.course.trim()),
    Boolean(student.academicYear),
    Boolean(student.locationState.trim()),
    student.skills.length > 0,
    student.preferredCategories.length > 0,
    student.dailyStudyMinutes >= 20,
  ];
  const profileCompletion = Math.round((completionChecks.filter(Boolean).length / completionChecks.length) * 100);

  const eligibleOpps = opportunities.filter(
    (o) => eligibilityMap[o.id]?.classification === 'eligible' && o.verificationStatus !== 'flagged'
  );
  const achievableGapOpps = opportunities.filter(
    (o) =>
      eligibilityMap[o.id]?.classification === 'potentially_eligible' &&
      eligibilityMap[o.id]?.isAchievableBeforeDeadline
  );

  const upcomingOpps = [...opportunities]
    .filter((o) => {
      const d = daysUntilDeadline(o.deadline);
      return d !== null && d >= 0 && o.verificationStatus !== 'flagged';
    })
    .sort((a, b) => (daysUntilDeadline(a.deadline) ?? 999) - (daysUntilDeadline(b.deadline) ?? 999))
    .slice(0, 4);

  const totalTasks = roadmaps.reduce((s, r) => s + r.tasks.length, 0);
  const completedTasks = roadmaps.reduce((s, r) => s + r.tasks.filter((t) => t.isCompleted).length, 0);
  const roadmapProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const savedOpps = opportunities.filter((o) => savedOpportunityIds.includes(o.id));
  const activeApps = applications.filter((a) => !['rejected', 'withdrawn'].includes(a.stage));

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              {t(language, 'welcomeBack')}, {student.fullName || 'Student'}
            </h1>
            {demoMode && <Badge variant="warning">Demo Workspace</Badge>}
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {student.course || 'Complete your academic profile'} · {student.skills.length} skills indexed ·{' '}
            {student.dailyStudyMinutes} mins/day study budget
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/scanner')}>
            <ScanLine className="h-4 w-4" /> Scan Poster
          </Button>
          <Button size="sm" onClick={() => navigate('/assistant')}>
            <Bot className="h-4 w-4" /> Ask Opportia AI
          </Button>
        </div>
      </div>

      {/* Onboarding Prompt if incomplete */}
      {!student.onboardingCompleted && (
        <Card className="border-primary/40 bg-primary/5">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-sm">Finish student onboarding to unlock personalized eligibility matching</div>
              <p className="text-xs text-muted-foreground">Add your academic year, skills, and daily study budget.</p>
            </div>
            <Button size="sm" onClick={() => navigate('/onboarding')}>
              Complete Onboarding <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Signature Feature: The Opportunity Journey (unified progress & milestones) */}
      <OpportunityJourney />

      {/* Top Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TiltCard className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-muted-foreground">{t(language, 'profileCompletion')}</div>
              <div className="mt-1 font-serif text-3xl text-foreground">
                <AnimatedCounter value={profileCompletion} suffix="%" />
              </div>
              <Link to="/settings" className="mt-2 text-xs text-primary hover:underline inline-flex items-center gap-1">
                Update profile <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <ProgressRing percent={profileCompletion} color="#111111" />
          </div>
        </TiltCard>

        <TiltCard className="p-5">
          <div className="text-xs text-muted-foreground">Eligible &amp; Achievable Matches</div>
          <div className="mt-1 font-serif text-3xl text-foreground">
            <AnimatedCounter value={eligibleOpps.length} />{' '}
            <span className="font-sans text-sm font-normal text-muted-foreground">ready</span> ·{' '}
            <span className="text-accent">
              <AnimatedCounter value={achievableGapOpps.length} />
            </span>{' '}
            <span className="font-sans text-sm font-normal text-muted-foreground">prep-ready</span>
          </div>
          <Link to="/reverse-engine" className="mt-2 text-xs text-primary hover:underline inline-flex items-center gap-1">
            Open Reverse Opportunity Engine <ArrowRight className="h-3 w-3" />
          </Link>
        </TiltCard>

        <TiltCard className="p-5">
          <div className="text-xs text-muted-foreground">{t(language, 'activeApplications')}</div>
          <div className="mt-1 font-serif text-3xl text-foreground">
            <AnimatedCounter value={activeApps.length} />
          </div>
          <Link to="/applications" className="mt-2 text-xs text-primary hover:underline inline-flex items-center gap-1">
            Manage Kanban &amp; Checklists <ArrowRight className="h-3 w-3" />
          </Link>
        </TiltCard>

        <TiltCard className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-muted-foreground">{t(language, 'roadmapProgress')}</div>
              <div className="mt-1 font-serif text-3xl text-foreground">
                <AnimatedCounter value={roadmapProgress} suffix="%" />
              </div>
              <div className="text-[11px] text-muted-foreground">
                {completedTasks}/{totalTasks} tasks
              </div>
              <Link to="/roadmaps" className="mt-1 text-xs text-primary hover:underline inline-flex items-center gap-1">
                Continue roadmap <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <ProgressRing percent={roadmapProgress} color="#2563EB" />
          </div>
        </TiltCard>
      </div>

      {/* Main Content Columns */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 cols: Achievable Gap & Eligible Recommendations */}
        <div className="lg:col-span-8 space-y-6">
          {/* Opportunities with Achievable Prep Gaps */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-accent" />
                  Opportunities With Achievable Preparation Gaps
                </CardTitle>
                <CardDescription>
                  Close specific learnable skill gaps before the deadline instead of missing out.
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/reverse-engine')}>
                Compare all
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {achievableGapOpps.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  No gap-preparation opportunities matched yet. Explore the marketplace to evaluate more listings.
                </div>
              ) : (
                achievableGapOpps.map((opp) => {
                  const analysis = eligibilityMap[opp.id];
                  return (
                    <div
                      key={opp.id}
                      className="rounded-xl border border-border p-4 hover:border-primary/40 transition-colors space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-muted-foreground">{opp.organizationName}</div>
                          <Link to={`/opportunities/${opp.id}`} className="font-semibold hover:text-primary">
                            {opp.title}
                          </Link>
                        </div>
                        <div className="flex items-center gap-2">
                          <VerificationBadge status={opp.verificationStatus} />
                          <EligibilityBadge classification={analysis.classification} />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                        <span>
                          Skill match: <strong className="text-foreground">{analysis.skillMatchPercent}%</strong>
                        </span>
                        <span>
                          Missing skills:{' '}
                          <strong className="text-accent">
                            {analysis.learnableSkillGaps.map((g) => g.label).join(', ')}
                          </strong>
                        </span>
                        <span>
                          Remaining: <strong className="text-foreground">{analysis.remainingDays} days</strong>
                        </span>
                        <span>
                          Est. prep: <strong className="text-foreground">~{analysis.estimatedPrepHours} hrs</strong>
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => navigate(`/reverse-engine?opp=${opp.id}`)}>
                          <Sparkles className="h-3.5 w-3.5" /> View Prep Plan
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => navigate(`/opportunities/${opp.id}`)}>
                          Inspect Details
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Eligible Currently */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2563EB]" />
                  Opportunities Matching Current Eligibility
                </CardTitle>
                <CardDescription>Listings where all checked criteria are satisfied.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/opportunities')}>
                Browse marketplace
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {eligibleOpps.length === 0 ? (
                <p className="text-sm text-muted-foreground">No fully matched listings right now. Check the marketplace or update your skills.</p>
              ) : (
                eligibleOpps.slice(0, 3).map((opp) => (
                  <div key={opp.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3.5">
                    <div>
                      <Link to={`/opportunities/${opp.id}`} className="font-medium text-sm hover:text-primary">
                        {opp.title}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {opp.organizationName} · Deadline: {formatDeadline(opp.deadline)}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => navigate(`/opportunities/${opp.id}`)}>
                      View <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right 4 cols: Deadlines, Saved, Activity, PathAI Shortcut */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Bot className="h-4 w-4 text-primary" /> PathAI Assistant
              </CardTitle>
              <CardDescription>
                Ask about eligibility rules, interview practice, or study plans in English, Hindi, or Marathi.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" size="sm" onClick={() => navigate('/assistant')}>
                Open PathAI Chat
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarClock className="h-4 w-4 text-primary" /> {t(language, 'upcomingDeadlines')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {upcomingOpps.map((opp) => {
                const days = daysUntilDeadline(opp.deadline);
                return (
                  <Link
                    key={opp.id}
                    to={`/opportunities/${opp.id}`}
                    className="flex items-center justify-between rounded-lg border border-border p-2.5 text-xs hover:bg-muted/60"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-medium truncate">{opp.title}</div>
                      <div className="text-muted-foreground">{formatDeadline(opp.deadline)}</div>
                    </div>
                    <Badge variant={days !== null && days <= 7 ? 'danger' : 'muted'}>
                      {days}d left
                    </Badge>
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Bookmark className="h-4 w-4 text-accent" /> {t(language, 'savedOpportunities')} ({savedOpps.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {savedOpps.length === 0 ? (
                <p className="text-xs text-muted-foreground">Save listings from Discovery to bookmark them here.</p>
              ) : (
                savedOpps.slice(0, 4).map((opp) => (
                  <Link
                    key={opp.id}
                    to={`/opportunities/${opp.id}`}
                    className="block rounded-lg border border-border p-2.5 text-xs hover:bg-muted/60"
                  >
                    <div className="font-medium truncate">{opp.title}</div>
                    <div className="text-muted-foreground">{opp.organizationName}</div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {notifications.slice(0, 3).map((n) => (
                <div key={n.id} className="rounded-lg bg-muted/60 p-2.5">
                  <div className="font-medium">{n.title}</div>
                  <div className="text-muted-foreground mt-0.5 line-clamp-2">{n.body}</div>
                </div>
              ))}
              <div className="flex gap-2 pt-1">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => navigate('/opportunities')}>
                  <Compass className="h-3.5 w-3.5" /> Explore
                </Button>
                <Button size="sm" variant="outline" className="flex-1" onClick={() => navigate('/roadmaps')}>
                  <BookOpen className="h-3.5 w-3.5" /> Roadmaps
                </Button>
                <Button size="sm" variant="outline" className="flex-1" onClick={() => navigate('/applications')}>
                  <KanbanSquare className="h-3.5 w-3.5" /> Tracker
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
