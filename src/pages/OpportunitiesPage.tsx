import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BarChart2,
  Bookmark,
  Calendar,
  Coins,
  ExternalLink,
  Flag,
  GitBranch,
  Search,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { MountainSunriseBackground } from '@/components/shared/MountainSunriseBackground';
import { useApp } from '@/contexts/AppContext';
import { daysUntilDeadline, formatDeadline } from '@/lib/utils';
import { evaluateOpportunityTrust } from '@/lib/engines/trustChecker';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { VerificationBadge } from '@/components/shared/StatusBadges';
import { TiltCard } from '@/components/fx/InteractiveFX';
import type { EligibilityClassification, OpportunityCategory, VerificationStatus } from '@/types/domain';

const CATEGORIES: Array<{ value: 'all' | OpportunityCategory; label: string }> = [
  { value: 'all', label: 'All Categories' },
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

export function OpportunitiesPage() {
  const {
    opportunities,
    eligibilityMap,
    savedOpportunityIds,
    toggleSaveOpportunity,
    createApplicationFromOpportunity,
    pushToast,
  } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | OpportunityCategory>(
    () => (searchParams.get('category') as OpportunityCategory) || 'all'
  );

  useEffect(() => {
    const paramCat = searchParams.get('category') as OpportunityCategory | null;
    if (paramCat) setCategory(paramCat);
  }, [searchParams]);
  const [mode, setMode] = useState<'all' | 'remote' | 'onsite' | 'hybrid'>('all');
  const [verification, setVerification] = useState<'all' | VerificationStatus>('all');
  const [eligibilityFilter, setEligibilityFilter] = useState<'all' | EligibilityClassification>('all');
  const [educationFilter, setEducationFilter] = useState('all');
  const [skillFilter, setSkillFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [deadlineFilter, setDeadlineFilter] = useState<'all' | '7' | '15' | '30'>('all');
  const [feeFilter, setFeeFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [compFilter, setCompFilter] = useState<'all' | 'compensated'>('all');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const filtered = useMemo(() => {
    return opportunities.filter((opp) => {
      const q = query.trim().toLowerCase();
      if (
        q &&
        !opp.title.toLowerCase().includes(q) &&
        !opp.organizationName.toLowerCase().includes(q) &&
        !opp.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (category !== 'all' && opp.category !== category) return false;
      if (mode !== 'all' && opp.mode !== mode) return false;
      if (verification !== 'all' && opp.verificationStatus !== verification) return false;
      if (eligibilityFilter !== 'all' && eligibilityMap[opp.id]?.classification !== eligibilityFilter) return false;
      if (
        educationFilter !== 'all' &&
        !opp.eligibilitySummary.toLowerCase().includes(educationFilter) &&
        !opp.requirements.some((r) => r.requirementValue.toLowerCase().includes(educationFilter))
      ) {
        return false;
      }
      if (
        skillFilter.trim() &&
        !opp.requiredSkills.some((s) => s.toLowerCase().includes(skillFilter.trim().toLowerCase()))
      ) {
        return false;
      }
      if (
        locationFilter.trim() &&
        !opp.location.toLowerCase().includes(locationFilter.trim().toLowerCase())
      ) {
        return false;
      }
      if (deadlineFilter !== 'all') {
        const d = daysUntilDeadline(opp.deadline);
        if (d === null || d < 0 || d > Number(deadlineFilter)) return false;
      }
      if (feeFilter === 'free' && !opp.isFreeToApply) return false;
      if (feeFilter === 'paid' && opp.isFreeToApply) return false;
      if (compFilter === 'compensated' && !(opp.compensationAmount && opp.compensationAmount > 0)) return false;
      return true;
    });
  }, [
    opportunities,
    query,
    category,
    mode,
    verification,
    eligibilityFilter,
    educationFilter,
    skillFilter,
    locationFilter,
    deadlineFilter,
    feeFilter,
    compFilter,
    eligibilityMap,
  ]);

  const handleShare = async (title: string, id: string) => {
    const shareUrl = `${window.location.origin}/opportunities/${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      pushToast({ title: 'Link copied to clipboard', description: title, variant: 'success' });
    } catch {
      pushToast({ title: 'Share link ready', description: shareUrl });
    }
  };

  return (
    <div className="space-y-6">
      {/* Mountain Sunrise Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-border">
        <MountainSunriseBackground compact />
        <div className="relative z-10 px-6 py-9 sm:px-9 sm:py-11 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl space-y-3">
            <div className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              <span>Discover</span>
              <span className="h-px w-8 bg-border" />
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.6rem] font-normal tracking-tight text-foreground leading-[1.1]">
              Opportunity <span className="text-[#5B21B6]">Discovery</span>
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Verified scholarships, internships, hackathons, fellowships and more.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="sm"
                className="group rounded-full bg-gradient-to-r from-[#5B21B6] to-[#25104F] text-white hover:opacity-95 px-5 h-9 shadow-sm transition-all duration-200"
                onClick={() => document.getElementById('opp-search-input')?.focus()}
              >
                Find Opportunities <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/scanner')}
                className="rounded-full bg-card/80 backdrop-blur-sm h-9 px-4 transition-all duration-200 hover:bg-card hover:border-[#5B21B6]/40"
              >
                Scan External Poster / URL
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Single Horizontal Category Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setCategory(c.value)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
              category === c.value
                ? 'border-[#25104F] bg-[#25104F] text-white shadow-sm'
                : 'border-border bg-card text-foreground hover:border-[#5B21B6]/40 hover:bg-[#E9DDFB]/30'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Simplified 2-Row Search & Filter Section */}
      <Card className="rounded-2xl border-border shadow-soft">
        <CardContent className="p-4 space-y-3">
          {/* Row 1: Search Input + Search Button */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="opp-search-input"
                aria-label="Search opportunities"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search opportunities by title, organization or keyword..."
                className="pl-10 rounded-xl bg-background/60 transition-all duration-200 focus:border-[#635BFF] focus:ring-2 focus:ring-[#635BFF]/20 focus:bg-background"
              />
            </div>
            <Button
              type="button"
              className="group rounded-xl bg-[#25104F] text-white hover:bg-[#5B21B6] px-6 h-10 shrink-0 transition-all duration-200"
              onClick={() => document.getElementById('opp-results-grid')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Search
            </Button>
          </div>

          {/* Row 2: 4 Core Dropdowns + Expandable Filters Toggle */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <select
              aria-label="Filter by education level"
              value={educationFilter}
              onChange={(e) => setEducationFilter(e.target.value)}
              className="h-9 rounded-xl border border-input bg-background/60 px-3 text-xs font-medium text-foreground"
            >
              <option value="all">All Education Levels</option>
              <option value="undergraduate">Undergraduate</option>
              <option value="diploma">Diploma</option>
              <option value="postgraduate">Postgraduate</option>
            </select>

            <Input
              aria-label="Filter by location"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Any Location (e.g. Remote)"
              className="h-9 rounded-xl bg-background/60 text-xs"
            />

            <select
              aria-label="Filter by deadline"
              value={deadlineFilter}
              onChange={(e) => setDeadlineFilter(e.target.value as typeof deadlineFilter)}
              className="h-9 rounded-xl border border-input bg-background/60 px-3 text-xs font-medium text-foreground"
            >
              <option value="all">Any Deadline</option>
              <option value="7">Within 7 days</option>
              <option value="15">Within 15 days</option>
              <option value="30">Within 30 days</option>
            </select>

            <select
              aria-label="Filter by eligibility status"
              value={eligibilityFilter}
              onChange={(e) => setEligibilityFilter(e.target.value as typeof eligibilityFilter)}
              className="h-9 rounded-xl border border-input bg-background/60 px-3 text-xs font-medium text-foreground"
            >
              <option value="all">Any Eligibility</option>
              <option value="eligible">Eligible now</option>
              <option value="potentially_eligible">Potentially eligible after prep</option>
              <option value="incomplete_info">Incomplete info</option>
              <option value="ineligible">Currently ineligible</option>
            </select>

            <button
              type="button"
              onClick={() => setShowMoreFilters((v) => !v)}
              className={`inline-flex h-9 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                showMoreFilters
                  ? 'border-[#5B21B6] bg-[#5B21B6] text-white'
                  : 'border-[#E9DDFB] bg-[#E9DDFB]/60 text-[#5B21B6] hover:bg-[#E9DDFB]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </button>
          </div>

          {/* Expandable Additional Filter Panel */}
          {showMoreFilters && (
            <div className="grid grid-cols-1 gap-2.5 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-5">
              <Input
                aria-label="Filter by required skill"
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value)}
                placeholder="Skill (e.g. React, Python)"
                className="h-9 rounded-xl bg-background/60 text-xs"
              />

              <select
                aria-label="Filter by work mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as typeof mode)}
                className="h-9 rounded-xl border border-input bg-background/60 px-3 text-xs font-medium text-foreground"
              >
                <option value="all">Remote &amp; Onsite (All)</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </select>

              <select
                aria-label="Filter by verification status"
                value={verification}
                onChange={(e) => setVerification(e.target.value as typeof verification)}
                className="h-9 rounded-xl border border-input bg-background/60 px-3 text-xs font-medium text-foreground"
              >
                <option value="all">All Verification Statuses</option>
                <option value="verified">Verified Only</option>
                <option value="pending">Pending Verification</option>
                <option value="flagged">Flagged / Caution</option>
              </select>

              <select
                aria-label="Filter by application fee"
                value={feeFilter}
                onChange={(e) => setFeeFilter(e.target.value as typeof feeFilter)}
                className="h-9 rounded-xl border border-input bg-background/60 px-3 text-xs font-medium text-foreground"
              >
                <option value="all">Any Application Fee</option>
                <option value="free">Zero Fee (Free to apply)</option>
                <option value="paid">Has Fee Listed</option>
              </select>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Filter by compensation"
                  value={compFilter}
                  onChange={(e) => setCompFilter(e.target.value as typeof compFilter)}
                  className="h-9 flex-1 rounded-xl border border-input bg-background/60 px-3 text-xs font-medium text-foreground"
                >
                  <option value="all">All Compensation</option>
                  <option value="compensated">With Stipend / Grant / Prize</option>
                </select>

                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 text-xs text-muted-foreground"
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                    setMode('all');
                    setVerification('all');
                    setEligibilityFilter('all');
                    setEducationFilter('all');
                    setSkillFilter('');
                    setLocationFilter('');
                    setDeadlineFilter('all');
                    setFeeFilter('all');
                    setCompFilter('all');
                  }}
                >
                  Clear
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results Count & Sort */}
      <div id="opp-results-grid" className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="font-medium">
          Showing {filtered.length} of {opportunities.length} opportunities
        </span>
        <span>Sort by: <strong className="text-foreground">Latest</strong></span>
      </div>

      {/* Results List */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-2">
            <div className="font-semibold">No opportunities match your current filters</div>
            <p className="text-sm text-muted-foreground">
              Try broadening your skill filter, deadline window, or verification filter.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((opp) => {
            const analysis = eligibilityMap[opp.id];
            const trust = evaluateOpportunityTrust(opp);
            const isSaved = savedOpportunityIds.includes(opp.id);
            const days = daysUntilDeadline(opp.deadline);

            return (
              <TiltCard key={opp.id} className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-soft transition-all duration-250 ease-out hover:-translate-y-1 hover:shadow-card hover:border-[#5B21B6]/35">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[#E9DDFB]/70 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#5B21B6] dark:bg-[#5B21B6]/30 dark:text-[#E9DDFB]">
                        {opp.category.replace('_', ' ')}
                      </span>
                      <VerificationBadge status={opp.verificationStatus} />
                      {opp.isDemo && <Badge variant="muted">Demo</Badge>}
                    </div>
                    <Link
                      to={`/opportunities/${opp.id}`}
                      aria-label={`Open ${opp.title}`}
                      className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </div>

                  <div>
                    <h3 className="text-base font-bold leading-snug text-foreground">
                      <Link to={`/opportunities/${opp.id}`} className="hover:text-[#5B21B6] transition-colors">
                        {opp.title}
                      </Link>
                    </h3>
                    <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {opp.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {opp.requiredSkills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-md border border-border bg-[#FAF6F5] px-2.5 py-0.5 text-[11px] font-medium text-foreground/80 dark:bg-muted"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>

                  {trust.riskLevel !== 'low_indicators' && (
                    <div className="rounded-lg border border-amber-300/70 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                      <strong>Trust Checker:</strong> {trust.scoreLabel} ({trust.indicators.length} indicator(s))
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                    <div className="flex items-start gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                      <div>
                        <div className="text-[10px] text-muted-foreground">Deadline</div>
                        <div className="font-semibold text-foreground">
                          {formatDeadline(opp.deadline)}
                          {days !== null && days >= 0 && (
                            <span className="text-[#5B21B6] dark:text-[#C4B5FD]"> ({days}d)</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <BarChart2 className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                      <div>
                        <div className="text-[10px] text-muted-foreground">Skill Match</div>
                        <div className="font-semibold text-foreground">{analysis?.skillMatchPercent ?? 0}%</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Coins className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                      <div>
                        <div className="text-[10px] text-muted-foreground">Fee</div>
                        <div className="font-semibold text-foreground">
                          {opp.isFreeToApply ? 'Free (₹0)' : `₹${opp.applicationFee}`}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
                    <Button size="sm" className="group rounded-full bg-[#25104F] text-white hover:bg-[#5B21B6] text-xs h-8 px-4 transition-all duration-200" onClick={() => navigate(`/opportunities/${opp.id}`)}>
                      Details <ExternalLink className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Button>
                    {analysis?.classification === 'potentially_eligible' && (
                      <Button size="sm" variant="outline" className="rounded-full text-xs h-8 transition-all duration-200 hover:border-[#5B21B6]/40" onClick={() => navigate(`/reverse-engine?opp=${opp.id}`)}>
                        <GitBranch className="h-3 w-3" /> Prep Plan
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full text-xs h-8 transition-all duration-200 hover:border-[#5B21B6]/40"
                      onClick={() => createApplicationFromOpportunity(opp, 'saved')}
                    >
                      Track
                    </Button>
                    <Button
                      size="icon"
                      variant={isSaved ? 'default' : 'ghost'}
                      className="h-8 w-8 rounded-full ml-auto transition-all duration-200 hover:scale-105"
                      aria-label={isSaved ? 'Unsave opportunity' : 'Save opportunity'}
                      onClick={() => toggleSaveOpportunity(opp.id)}
                    >
                      <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Share opportunity"
                      onClick={() => handleShare(opp.title, opp.id)}
                    >
                      <Share2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Report listing"
                      onClick={() => navigate(`/opportunities/${opp.id}?report=1`)}
                    >
                      <Flag className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </TiltCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
