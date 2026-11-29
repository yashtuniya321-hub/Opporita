import { useState } from 'react';
import { CheckCircle2, Flag, Lock, ShieldCheck, Users, XCircle } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { formatDeadline } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/radix';
import { VerificationBadge } from '@/components/shared/StatusBadges';

export function AdminPage() {
  const {
    demoMode,
    opportunities,
    mentors,
    reports,
    auditLogs,
    adminVerifyOpportunity,
    adminVerifyMentor,
    adminResolveReport,
    apiHealth,
  } = useApp();

  const [tab, setTab] = useState('opportunities');

  const pendingOpps = opportunities.filter((o) => o.verificationStatus !== 'verified');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" /> Platform Administration &amp; Verification
          </h1>
          <p className="text-sm text-muted-foreground">
            Verify opportunities, approve mentors, moderate reported listings, and inspect immutable audit logs.
          </p>
        </div>
        {demoMode ? (
          <Badge variant="warning">Demo Admin View (Local)</Badge>
        ) : (
          <Badge variant="success">Database RBAC Enforced</Badge>
        )}
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Pending / Flagged Listings</CardDescription>
            <CardTitle className="text-2xl">{pendingOpps.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">Requires authorized verification</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Open Safety Reports</CardDescription>
            <CardTitle className="text-2xl text-red-600">
              {reports.filter((r) => r.status === 'open').length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">Trust Checker escalations</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Mentors Pending Approval</CardDescription>
            <CardTitle className="text-2xl">
              {mentors.filter((m) => m.verificationStatus !== 'verified').length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">Verified mentors: {mentors.filter((m) => m.verificationStatus === 'verified').length}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Server Configuration</CardDescription>
            <CardTitle className="text-sm pt-1">
              Gemini: {apiHealth.geminiConfigured ? 'Ready' : 'Missing Key'} · Admin DB:{' '}
              {apiHealth.supabaseAdminConfigured ? 'Ready' : 'Missing Key'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">Secrets kept server-side only</CardContent>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="opportunities">Opportunity Queue</TabsTrigger>
          <TabsTrigger value="reports">Reported Listings ({reports.length})</TabsTrigger>
          <TabsTrigger value="mentors">Mentor Verification</TabsTrigger>
          <TabsTrigger value="audit">Audit Logs ({auditLogs.length})</TabsTrigger>
          <TabsTrigger value="security">Security &amp; Roles</TabsTrigger>
        </TabsList>

        <TabsContent value="opportunities" className="space-y-3">
          {opportunities.map((opp) => (
            <Card key={opp.id}>
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <VerificationBadge status={opp.verificationStatus} />
                    <span className="text-xs text-muted-foreground">{opp.organizationName}</span>
                  </div>
                  <div className="font-semibold text-sm">{opp.title}</div>
                  <div className="text-xs text-muted-foreground">
                    Deadline: {formatDeadline(opp.deadline)} · Fee: ₹{opp.applicationFee} · URL: {opp.officialUrl || 'None'}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="accent" onClick={() => adminVerifyOpportunity(opp.id, 'verified')}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => adminVerifyOpportunity(opp.id, 'flagged')}>
                    <Flag className="h-3.5 w-3.5" /> Flag
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => adminVerifyOpportunity(opp.id, 'rejected')}>
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="reports" className="space-y-3">
          {reports.map((rep) => (
            <Card key={rep.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm">{rep.opportunityTitle}</div>
                    <div className="text-xs text-muted-foreground">
                      Reported by {rep.reporterName} · Reason: {rep.reason}
                    </div>
                  </div>
                  <Badge variant={rep.status === 'open' ? 'danger' : 'success'} className="capitalize">
                    {rep.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{rep.details}</p>
                {rep.status === 'open' && (
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={async () => {
                        await adminVerifyOpportunity(rep.opportunityId, 'rejected');
                        await adminResolveReport(rep.id, 'resolved', 'Listing rejected after report verification.');
                      }}
                    >
                      Remove Listing &amp; Resolve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => adminResolveReport(rep.id, 'dismissed', 'Reviewed and dismissed.')}
                    >
                      Dismiss Report
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="mentors" className="space-y-3">
          {mentors.map((mentor) => (
            <Card key={mentor.userId}>
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{mentor.fullName}</span>
                    <VerificationBadge status={mentor.verificationStatus} />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {mentor.headline} · {mentor.organizationName}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="accent" onClick={() => adminVerifyMentor(mentor.userId, 'verified')}>
                    Approve Mentor
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => adminVerifyMentor(mentor.userId, 'rejected')}>
                    Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="audit" className="space-y-2">
          {auditLogs.map((log) => (
            <div key={log.id} className="rounded-lg border border-border bg-card p-3 text-xs flex flex-wrap justify-between gap-2">
              <div>
                <span className="font-mono font-semibold text-primary">{log.action}</span>{' '}
                <span className="text-muted-foreground">on {log.targetTable} ({log.targetId})</span>
                <div className="text-muted-foreground mt-0.5">{log.details}</div>
              </div>
              <div className="text-right text-muted-foreground">
                <div>{log.actorLabel}</div>
                <div>{formatDeadline(log.createdAt)}</div>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="h-4 w-4 text-primary" /> Server &amp; Database RBAC Enforcement
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>
                • New user registrations receive strictly the <code>student</code> role via the <code>handle_new_user()</code> SQL trigger.
              </p>
              <p>
                • <code>guard_verification_fields()</code> trigger prevents non-admin database clients from setting <code>verification_status = &apos;verified&apos;</code> on opportunities or mentor profiles.
              </p>
              <p>
                • Privileged admin operations validate the caller&apos;s Supabase JWT and query <code>user_roles</code> inside <code>/api/admin/action</code> before using the service-role client.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-medium text-foreground">
                <Users className="h-4 w-4 text-accent" /> Use Supabase Dashboard or verified Admin API to grant mentor/institution/admin roles in production.
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
