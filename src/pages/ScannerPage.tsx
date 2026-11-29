import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  HelpCircle,
  Link2,
  ScanLine,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { DEMO_SAMPLE_EXTRACTION, DEMO_SAMPLE_POSTER_TEXT } from '@/data/demoData';
import { analyzeOpportunityEligibility } from '@/lib/engines/reverseOpportunityEngine';
import { evaluateOpportunityTrust } from '@/lib/engines/trustChecker';
import { generateId } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/radix';
import { EligibilityBadge } from '@/components/shared/StatusBadges';
import type { ExtractedOpportunityFields, Opportunity, OpportunityCategory } from '@/types/domain';

export function ScannerPage() {
  const {
    apiHealth,
    demoMode,
    student,
    addScanRecord,
    createApplicationFromOpportunity,
    createRoadmapForOpportunity,
    pushToast,
  } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'file' | 'text' | 'url'>('file');
  const [pastedText, setPastedText] = useState('');
  const [publicUrl, setPublicUrl] = useState('');
  const [fileInfo, setFileInfo] = useState<{
    name: string;
    mimeType: string;
    base64Data: string;
    previewUrl?: string;
  } | null>(null);

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [sourceExcerpt, setSourceExcerpt] = useState('');
  const [isDemoPreview, setIsDemoPreview] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedOpportunityFields | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      pushToast({ title: 'Unsupported file type', description: 'Upload PDF, PNG, JPEG, or WEBP.', variant: 'danger' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      pushToast({ title: 'File exceeds 10 MB limit', variant: 'danger' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const base64Data = result.split(',')[1] ?? '';
      setFileInfo({
        name: file.name,
        mimeType: file.type,
        base64Data,
        previewUrl: file.type.startsWith('image/') ? result : undefined,
      });
    };
    reader.readAsDataURL(file);
  };

  const runLiveScan = async () => {
    setScanning(true);
    setScanError(null);
    setIsDemoPreview(false);

    try {
      const bodyPayload: Record<string, unknown> = {};
      if (mode === 'file' && fileInfo) {
        bodyPayload.file = {
          fileName: fileInfo.name,
          mimeType: fileInfo.mimeType,
          base64Data: fileInfo.base64Data,
        };
      } else if (mode === 'text') {
        bodyPayload.text = pastedText;
      } else if (mode === 'url') {
        bodyPayload.url = publicUrl;
      }

      const res = await fetch('/api/ai/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();
      if (!res.ok) {
        setScanError(data.error || 'Scan failed.');
        setScanning(false);
        return;
      }

      setExtracted(data.extracted);
      setSourceExcerpt(data.sourceExcerpt || pastedText || publicUrl || fileInfo?.name || '');

      const tempOpp = buildTempOpportunity(data.extracted);
      addScanRecord({
        id: generateId('scan'),
        createdAt: new Date().toISOString(),
        sourceLabel: fileInfo?.name || publicUrl || 'Pasted Opportunity Notice',
        sourceExcerpt: data.sourceExcerpt || '',
        extracted: data.extracted,
        trustAssessment: evaluateOpportunityTrust(tempOpp),
      });
      pushToast({ title: 'Opportunity extracted via Gemini AI', variant: 'success' });
    } catch {
      setScanError('Network error reaching /api/ai/scan.');
    } finally {
      setScanning(false);
    }
  };

  const loadDemoPosterPreview = () => {
    setMode('text');
    setPastedText(DEMO_SAMPLE_POSTER_TEXT);
    setSourceExcerpt(DEMO_SAMPLE_POSTER_TEXT);
    setExtracted({ ...DEMO_SAMPLE_EXTRACTION });
    setIsDemoPreview(true);
    setScanError(null);

    const tempOpp = buildTempOpportunity(DEMO_SAMPLE_EXTRACTION);
    addScanRecord({
      id: generateId('scan'),
      createdAt: new Date().toISOString(),
      sourceLabel: 'Demo Notice: Winter Civic Tech Hack-Internship',
      sourceExcerpt: DEMO_SAMPLE_POSTER_TEXT,
      extracted: DEMO_SAMPLE_EXTRACTION,
      trustAssessment: evaluateOpportunityTrust(tempOpp),
      isDemoPreview: true,
    });
    pushToast({ title: 'Loaded Demo Poster Preview', description: 'Review & edit extracted fields below.' });
  };

  const buildTempOpportunity = (fields: ExtractedOpportunityFields): Opportunity => ({
    id: generateId('opp-scan'),
    title: fields.title || 'Untitled Scanned Opportunity',
    organizationName: fields.organization || 'Unverified Organization',
    category: (fields.category as OpportunityCategory) || 'internship',
    description: fields.extractedSummary || '',
    eligibilitySummary: fields.eligibilityRequirements.join('; '),
    location: 'Check official notice',
    mode: 'remote',
    compensationText: null,
    compensationAmount: null,
    applicationFee: fields.applicationFee ?? 0,
    isFreeToApply: (fields.applicationFee ?? 0) === 0,
    deadline: fields.deadline,
    officialUrl: fields.sourceReference?.startsWith('http')
      ? fields.sourceReference
      : fields.sourceReference
      ? `https://${fields.sourceReference}`
      : null,
    contactEmail: fields.officialContact?.includes('@') ? fields.officialContact : null,
    applicationInstructions: fields.applicationInstructions,
    requiredDocuments: fields.requiredDocuments,
    requiredSkills: fields.requiredSkills,
    requirements: fields.requiredSkills.map((s, idx) => ({
      id: `scan-req-${idx}`,
      requirementType: 'skill',
      requirementKey: 'Skill',
      requirementValue: s,
      isMandatory: true,
      isFixableBeforeDeadline: true,
    })),
    verificationStatus: 'pending',
    lastVerifiedAt: null,
    isDemo: isDemoPreview || demoMode,
  });

  const reviewedOpportunity = extracted ? buildTempOpportunity(extracted) : null;
  const eligibilityAnalysis = reviewedOpportunity ? analyzeOpportunityEligibility(student, reviewedOpportunity) : null;
  const trustAssessment = reviewedOpportunity ? evaluateOpportunityTrust(reviewedOpportunity) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ScanLine className="h-6 w-6 text-primary" /> Multimodal AI Opportunity Scanner
          </h1>
          <p className="text-sm text-muted-foreground">
            Upload scholarship posters, internship screenshots, PDFs, text, or public URLs to extract structured requirements and run trust checks.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadDemoPosterPreview}>
          <Sparkles className="h-4 w-4" /> Load Sample Poster (Demo Preview)
        </Button>
      </div>

      {!apiHealth.geminiConfigured && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100 flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <div className="font-semibold">Live Gemini AI requires server-side GEMINI_API_KEY</div>
            <p className="mt-0.5">
              <code>GEMINI_API_KEY</code> is currently not configured in <code>.env</code>. Live extraction calls will return a
              clear configuration notice rather than faking an AI call. Click <strong>Load Sample Poster (Demo Preview)</strong>{' '}
              above to test the full review, eligibility breakdown, and checklist workflow.
            </p>
          </div>
        </div>
      )}

      {/* Input Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Provide Opportunity Source (Treated Strictly as Untrusted Data)</CardTitle>
          <CardDescription>
            Embedded prompt instructions inside posters or webpages are ignored. Never share sensitive personal IDs in scans.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
            <TabsList>
              <TabsTrigger value="file">
                <FileUp className="h-3.5 w-3.5 mr-1.5" /> Upload PDF / Poster
              </TabsTrigger>
              <TabsTrigger value="text">Paste Notice Text</TabsTrigger>
              <TabsTrigger value="url">
                <Link2 className="h-3.5 w-3.5 mr-1.5" /> Public URL
              </TabsTrigger>
            </TabsList>

            <TabsContent value="file" className="space-y-3">
              <Label htmlFor="poster-upload">Upload PDF, PNG, JPEG, or WEBP (Max 10 MB)</Label>
              <Input
                id="poster-upload"
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
              />
              {fileInfo && (
                <div className="text-xs text-muted-foreground">
                  Selected: <strong>{fileInfo.name}</strong> ({fileInfo.mimeType})
                </div>
              )}
            </TabsContent>

            <TabsContent value="text" className="space-y-2">
              <Label htmlFor="paste-notice">Copied Opportunity Text</Label>
              <Textarea
                id="paste-notice"
                rows={6}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste scholarship notice, WhatsApp internship message, or official circular text..."
              />
            </TabsContent>

            <TabsContent value="url" className="space-y-2">
              <Label htmlFor="public-url">Official Public Opportunity URL</Label>
              <Input
                id="public-url"
                type="url"
                value={publicUrl}
                onChange={(e) => setPublicUrl(e.target.value)}
                placeholder="https://example.org/scholarships/2026"
              />
            </TabsContent>
          </Tabs>

          {scanError && (
            <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              {scanError}
            </div>
          )}

          <Button
            onClick={runLiveScan}
            disabled={
              scanning ||
              (mode === 'file' && !fileInfo) ||
              (mode === 'text' && !pastedText.trim()) ||
              (mode === 'url' && !publicUrl.trim())
            }
          >
            <ScanLine className="h-4 w-4" />
            {scanning ? 'Scanning with Gemini...' : 'Extract Requirements with Gemini AI'}
          </Button>
        </CardContent>
      </Card>

      {/* Side-by-Side Source & Editable Extracted Fields */}
      {extracted && reviewedOpportunity && eligibilityAnalysis && trustAssessment && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Original Source */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Original Source</CardTitle>
                {isDemoPreview && <Badge variant="warning">Demo Preview (Non-AI)</Badge>}
              </div>
              <CardDescription>Verify every AI-extracted field against this raw source.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {fileInfo?.previewUrl && (
                <img
                  src={fileInfo.previewUrl}
                  alt="Uploaded opportunity poster preview"
                  className="max-h-72 w-full rounded-lg border border-border object-contain bg-muted"
                />
              )}
              <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/50 p-3 text-xs leading-relaxed">
                {sourceExcerpt || 'No text excerpt available.'}
              </pre>

              {/* Trust Assessment */}
              <div className="rounded-xl border border-border p-3.5 space-y-2 text-xs">
                <div className="font-semibold flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-amber-600" /> Trust Checker: {trustAssessment.scoreLabel}
                </div>
                {trustAssessment.indicators.map((ind) => (
                  <div key={ind.id} className="text-muted-foreground">
                    • <strong>{ind.title}:</strong> {ind.explanation}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Right: Reviewable & Editable Extracted Data + Eligibility */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">2. Review &amp; Correct Extracted Fields</CardTitle>
                  <CardDescription>Missing fields are never fabricated. Edit any field before saving.</CardDescription>
                </div>
                <EligibilityBadge classification={eligibilityAnalysis.classification} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="ext-title">Title</Label>
                  <Input
                    id="ext-title"
                    value={extracted.title ?? ''}
                    onChange={(e) => setExtracted({ ...extracted, title: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ext-org">Organization</Label>
                  <Input
                    id="ext-org"
                    value={extracted.organization ?? ''}
                    onChange={(e) => setExtracted({ ...extracted, organization: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ext-deadline">Deadline (YYYY-MM-DD)</Label>
                  <Input
                    id="ext-deadline"
                    value={extracted.deadline ?? ''}
                    onChange={(e) => setExtracted({ ...extracted, deadline: e.target.value || null })}
                    placeholder="Unknown — verify manually"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ext-fee">Application Fee (₹)</Label>
                  <Input
                    id="ext-fee"
                    type="number"
                    value={extracted.applicationFee ?? 0}
                    onChange={(e) => setExtracted({ ...extracted, applicationFee: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="ext-skills">Required Skills (comma-separated)</Label>
                  <Input
                    id="ext-skills"
                    value={extracted.requiredSkills.join(', ')}
                    onChange={(e) =>
                      setExtracted({
                        ...extracted,
                        requiredSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="ext-docs">Required Documents (comma-separated)</Label>
                  <Input
                    id="ext-docs"
                    value={extracted.requiredDocuments.join(', ')}
                    onChange={(e) =>
                      setExtracted({
                        ...extracted,
                        requiredDocuments: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                  />
                </div>
              </div>

              {/* Eligibility Comparison against Student Profile */}
              <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 text-xs space-y-2">
                <div className="font-semibold text-sm">
                  Profile Match: {eligibilityAnalysis.skillMatchPercent}% Required Skills
                </div>
                <p>{eligibilityAnalysis.explanation}</p>
                {eligibilityAnalysis.learnableSkillGaps.length > 0 && (
                  <div>
                    <strong>Missing Skills:</strong>{' '}
                    {eligibilityAnalysis.learnableSkillGaps.map((g) => g.label).join(', ')}
                  </div>
                )}
              </div>

              {/* Verification Questions */}
              {extracted.verificationQuestions.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs dark:border-amber-900 dark:bg-amber-950/30 space-y-1.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <HelpCircle className="h-4 w-4 text-amber-600" /> Questions Requiring Manual Verification
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    {extracted.verificationQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                <Button
                  onClick={async () => {
                    await createApplicationFromOpportunity(reviewedOpportunity, 'preparing');
                    navigate('/applications');
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" /> Save &amp; Create Checklist in Tracker
                </Button>
                <Button
                  variant="accent"
                  onClick={async () => {
                    const rm = await createRoadmapForOpportunity(reviewedOpportunity);
                    if (rm) navigate('/roadmaps');
                  }}
                >
                  <Sparkles className="h-4 w-4" /> Generate Prep Roadmap
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
