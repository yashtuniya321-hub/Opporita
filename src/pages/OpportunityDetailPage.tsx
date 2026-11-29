import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Flag,
  GitBranch,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { formatDeadline } from '@/lib/utils';
import { evaluateOpportunityTrust } from '@/lib/engines/trustChecker';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/radix';
import { EligibilityBadge, VerificationBadge } from '@/components/shared/StatusBadges';

export function OpportunityDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    opportunities,
    eligibilityMap,
    savedOpportunityIds,
    toggleSaveOpportunity,
    createApplicationFromOpportunity,
    createRoadmapForOpportunity,
    submitOpportunityReport,
  } = useApp();

  const opp = opportunities.find((o) => o.id === id);
  const [reportOpen, setReportOpen] = useState(searchParams.get('report') === '1');
  const [reportReason, setReportReason] = useState('Suspicious fee or misleading claim');
  const [reportDetails, setReportDetails] = useState('');

  if (!opp) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <div className="font-semibold">Opportunity not found</div>
          <Button onClick={() => navigate('/opportunities')}>Back to Marketplace</Button>
        </CardContent>
      </Card>
    );
  }

  const analysis = eligibilityMap[opp.id];
  const trust = evaluateOpportunityTrust(opp);
  const isSaved = savedOpportunityIds.includes(opp.id);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitOpportunityReport(
      opp,
      reportReason,
      reportDetails,
      trust.indicators.map((i) => i.category)
    );
    setReportOpen(false);
    setReportDetails('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/opportunities" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Opportunities
        </Link>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => toggleSaveOpportunity(opp.id)}>
            <Bookmark className="h-4 w-4" /> {isSaved ? 'Saved' : 'Save'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setReportOpen(true)}>
            <Flag className="h-4 w-4" /> Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="capitalize">{opp.category.replace('_', ' ')}</Badge>
                <VerificationBadge status={opp.verificationStatus} />
                {analysis && <EligibilityBadge classification={analysis.classification} />}
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground">{opp.organizationName}</div>
                <CardTitle className="text-2xl mt-0.5">{opp.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-sm leading-relaxed">{opp.description}</p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl bg-muted/50 p-4 text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">Deadline</div>
                  <div className="font-semibold">{formatDeadline(opp.deadline)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Location &amp; Mode</div>
                  <div className="font-semibold capitalize">{opp.mode} · {opp.location}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Compensation / Award</div>
                  <div className="font-semibold">{opp.compensationText || 'Not specified'}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Application Fee</div>
                  <div className="font-semibold">{opp.isFreeToApply ? 'Free (₹0)' : `₹${opp.applicationFee}`}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Last Verified</div>
                  <div className="font-semibold">{opp.lastVerifiedAt ? formatDeadline(opp.lastVerifiedAt) : 'Not verified yet'}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Official Source</div>
                  {opp.officialUrl ? (
                    <a
                      href={opp.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      Official Website <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-amber-700 font-medium">Missing official URL</span>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-sm font-semibold mb-1.5">Eligibility Criteria</h2>
                <p className="text-sm text-muted-foreground">{opp.eligibilitySummary || 'Review requirements below.'}</p>
              </div>

              <div>
                <h2 className="text-sm font-semibold mb-1.5">Required Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {opp.requiredSkills.length ? (
                    opp.requiredSkills.map((s) => <Badge key={s}>{s}</Badge>)
                  ) : (
                    <span className="text-xs text-muted-foreground">No specific technical skills listed.</span>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-sm font-semibold mb-1.5">Required Documents</h2>
                <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                  {opp.requiredDocuments.length ? (
                    opp.requiredDocuments.map((d) => <li key={d}>{d}</li>)
                  ) : (
                    <li>No special documents listed.</li>
                  )}
                </ul>
              </div>

              <div>
                <h2 className="text-sm font-semibold mb-1.5">Application Instructions</h2>
                <p className="text-sm text-muted-foreground">{opp.applicationInstructions || 'Follow official source instructions.'}</p>
              </div>

              <div className="flex flex-wrap gap-3 pt-2 border-t border-border">
                <Button
                  onClick={async () => {
                    await createApplicationFromOpportunity(opp, 'preparing');
                    navigate('/applications');
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" /> Track &amp; Apply
                </Button>
                <Button
                  variant="accent"
                  onClick={async () => {
                    const rm = await createRoadmapForOpportunity(opp);
                    if (rm) navigate('/roadmaps');
                  }}
                >
                  <GitBranch className="h-4 w-4" /> Generate Prep Roadmap
                </Button>
                <Button variant="outline" onClick={() => navigate(`/reverse-engine?opp=${opp.id}`)}>
                  Open in Reverse Engine
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Eligibility Breakdown & Trust Checker */}
        <div className="lg:col-span-4 space-y-6">
          {analysis && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Eligibility Analysis</CardTitle>
                <CardDescription>Required skill coverage: {analysis.skillMatchPercent}%</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <p className="leading-relaxed">{analysis.explanation}</p>
                {analysis.fixedRestrictions.length > 0 && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                    <div className="font-semibold mb-1">Fixed Restrictions</div>
                    {analysis.fixedRestrictions.map((f, i) => (
                      <div key={i}>• {f.detail}</div>
                    ))}
                  </div>
                )}
                {analysis.learnableSkillGaps.length > 0 && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-foreground dark:border-blue-900 dark:bg-[#0F172A]/40 dark:text-[#BFDBFE]">
                    <div className="font-semibold mb-1">Learnable Skill Gaps</div>
                    {analysis.learnableSkillGaps.map((g, i) => (
                      <div key={i}>• {g.label} (~{g.estimatedPrepHours} hrs)</div>
                    ))}
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground">{analysis.cautionNotice}</p>
              </CardContent>
            </Card>
          )}

          {/* Explainable Trust Checker */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                {trust.riskLevel === 'high_caution' ? (
                  <ShieldAlert className="h-4 w-4 text-red-600" />
                ) : trust.riskLevel === 'moderate_caution' ? (
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                )}
                Explainable Trust Checker
              </CardTitle>
              <CardDescription>{trust.scoreLabel}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {trust.indicators.length === 0 ? (
                <div className="rounded-lg bg-blue-50 p-3 text-foreground dark:bg-[#0F172A]/40 dark:text-[#BFDBFE]">
                  No automated risk indicators triggered across verified source, fee, domain, and instruction checks.
                </div>
              ) : (
                trust.indicators.map((ind) => (
                  <div
                    key={ind.id}
                    className={`rounded-lg border p-3 ${
                      ind.severity === 'high'
                        ? 'border-red-300 bg-red-50/80 dark:border-red-900 dark:bg-red-950/40'
                        : 'border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30'
                    }`}
                  >
                    <div className="font-semibold">{ind.title}</div>
                    <p className="mt-1 text-muted-foreground">{ind.explanation}</p>
                  </div>
                ))
              )}
              <p className="text-[11px] text-muted-foreground">{trust.disclaimer}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Report Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report Suspicious or Inaccurate Listing</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitReport} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="report-reason">Primary Reason</Label>
              <Input
                id="report-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="report-details">Observable Evidence / Details</Label>
              <Textarea
                id="report-details"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe fee requests, broken official links, expired dates, or inconsistent contact info..."
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive">
                Submit Report
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
