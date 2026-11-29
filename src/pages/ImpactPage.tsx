import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { HeartHandshake, Info, TrendingUp } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const CHART_COLORS = ['#4F46E5', '#14B8A6', '#0F172A', '#F59E0B'];

export function ImpactPage() {
  const { demoMode, opportunities, eligibilityMap, applications, roadmaps, student } = useApp();

  const eligibleCount = opportunities.filter(
    (o) =>
      eligibilityMap[o.id]?.classification === 'eligible' ||
      eligibilityMap[o.id]?.classification === 'potentially_eligible'
  ).length;

  const applicationsCompleted = applications.filter((a) =>
    ['applied', 'interview', 'selected'].includes(a.stage)
  ).length;

  const roadmapsCompleted = roadmaps.filter((r) => r.status === 'completed').length;
  const tasksCompleted = roadmaps.reduce(
    (sum, r) => sum + r.tasks.filter((t) => t.isCompleted).length,
    0
  );

  const interviewsReported = applications.filter(
    (a) => a.stage === 'interview' && a.outcomeVoluntarilyReported
  ).length;

  const selectionsReported = applications.filter(
    (a) => a.stage === 'selected' && a.outcomeVoluntarilyReported
  ).length;

  const scholarshipsReported = applications.filter(
    (a) => a.category === 'scholarship' && a.stage === 'selected' && a.outcomeVoluntarilyReported
  ).length;

  const outcomeBarData = [
    { name: 'Eligible/Prep Found', count: eligibleCount },
    { name: 'Roadmap Tasks Done', count: tasksCompleted },
    { name: 'Roadmaps Finished', count: roadmapsCompleted },
    { name: 'Apps Submitted', count: applicationsCompleted },
    { name: 'Interviews (Voluntary)', count: interviewsReported },
    { name: 'Selections (Voluntary)', count: selectionsReported },
  ];

  const categoryBreakdown = [
    {
      name: 'Internships',
      value: opportunities.filter((o) => o.category === 'internship').length,
    },
    {
      name: 'Scholarships',
      value: opportunities.filter((o) => o.category === 'scholarship').length,
    },
    {
      name: 'Hackathons',
      value: opportunities.filter((o) => o.category === 'hackathon').length,
    },
    {
      name: 'Other Programs',
      value: opportunities.filter((o) => !['internship', 'scholarship', 'hackathon'].includes(o.category)).length,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <TrendingUp className="h-6 w-6 text-primary" /> Social Impact Dashboard
            </h1>
            {demoMode && <Badge variant="warning">DEMO DATA — Not Live Production Metrics</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            Measuring tangible student progression and voluntarily reported outcomes instead of vanity metrics.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-xs text-muted-foreground flex items-start gap-2">
        <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        <span>
          Every metric below is computed directly from recorded workspace actions (never fabricated). Regional participation is
          included only when explicit consent is granted (current consent:{' '}
          <strong>{student.underservedRegionConsent ? `Granted (${student.locationState || 'Unspecified'})` : 'Not granted'}</strong>).
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Eligible / Prep-Ready Discovered</CardDescription>
            <CardTitle className="text-2xl">{eligibleCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">Opportunities within reach</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Preparation Tasks Completed</CardDescription>
            <CardTitle className="text-2xl text-accent">{tasksCompleted}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {roadmapsCompleted} full roadmap(s) completed
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Applications Completed</CardDescription>
            <CardTitle className="text-2xl text-primary">{applicationsCompleted}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">Submitted / Interview / Selected</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Voluntary Outcomes Reported</CardDescription>
            <CardTitle className="text-2xl">
              {interviewsReported + selectionsReported}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                ({scholarshipsReported} scholarship)
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">Opt-in interview &amp; selection logs</CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="text-base">Student Progression Funnel</CardTitle>
            <CardDescription>Live workspace count across discovery, preparation, and submission stages.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={outcomeBarData} margin={{ top: 10, right: 16, left: -10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 text-accent" /> Opportunity Mix
            </CardTitle>
            <CardDescription>Distribution across tracked categories.</CardDescription>
          </CardHeader>
          <CardContent className="h-72 flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height="85%">
              <PieChart>
                <Pie data={categoryBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} label>
                  {categoryBreakdown.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
