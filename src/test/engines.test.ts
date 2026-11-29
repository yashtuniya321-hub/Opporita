import { describe, expect, it } from 'vitest';
import { DEMO_OPPORTUNITIES, DEMO_STUDENT_PROFILE } from '@/data/demoData';
import {
  analyzeOpportunityEligibility,
  generatePreparationRoadmap,
  recalculateRoadmapSchedule,
} from '@/lib/engines/reverseOpportunityEngine';
import { evaluateOpportunityTrust } from '@/lib/engines/trustChecker';
import { isSafePublicUrl, validateUploadedFile } from '../../api/_lib/validation';

describe('Reverse Opportunity Engine', () => {
  it('computes 60% skill match and potentially_eligible for missing React & GitHub', () => {
    const internship = DEMO_OPPORTUNITIES[0];
    const analysis = analyzeOpportunityEligibility(DEMO_STUDENT_PROFILE, internship);

    expect(analysis.skillMatchPercent).toBe(60);
    expect(analysis.classification).toBe('potentially_eligible');
    expect(analysis.learnableSkillGaps.map((g) => g.label)).toEqual(['React', 'GitHub']);
    expect(analysis.fixedRestrictions).toHaveLength(0);
    expect(analysis.isAchievableBeforeDeadline).toBe(true);
  });

  it('flags fixed graduation year restrictions as ineligible without misleading roadmap', () => {
    const fellowship = DEMO_OPPORTUNITIES.find((o) => o.id === 'opp-demo-final-year-fellowship')!;
    const analysis = analyzeOpportunityEligibility(DEMO_STUDENT_PROFILE, fellowship);

    expect(analysis.classification).toBe('ineligible');
    expect(analysis.fixedRestrictions.length).toBeGreaterThan(0);
    expect(analysis.isAchievableBeforeDeadline).toBe(false);
  });

  it('recalculates roadmap schedule when student changes daily available study time', () => {
    const internship = DEMO_OPPORTUNITIES[0];
    const analysis = analyzeOpportunityEligibility(DEMO_STUDENT_PROFILE, internship);
    const roadmap = generatePreparationRoadmap(DEMO_STUDENT_PROFILE, internship, analysis, 90);
    expect(roadmap.tasks.length).toBeGreaterThan(3);

    const compressed = recalculateRoadmapSchedule(roadmap, 30);
    expect(compressed.dailyMinutes).toBe(30);
    const maxDay = Math.max(...compressed.tasks.map((t) => t.dayNumber));
    expect(maxDay).toBeGreaterThanOrEqual(2);
  });
});

describe('Opportunity Trust Checker', () => {
  it('detects suspicious registration fee, unrealistic earnings, webmail, and Aadhaar/bank requests', () => {
    const suspicious = DEMO_OPPORTUNITIES.find((o) => o.id === 'opp-demo-suspicious-listing')!;
    const assessment = evaluateOpportunityTrust(suspicious);

    expect(assessment.riskLevel).toBe('high_caution');
    const categories = assessment.indicators.map((i) => i.category);
    expect(categories).toContain('suspicious_fee');
    expect(categories).toContain('unrealistic_earnings');
    expect(categories).toContain('inconsistent_info');
    expect(categories).toContain('sensitive_data_request');
  });

  it('reports low indicators for verified zero-fee institutional opportunities', () => {
    const verifiedOpp = DEMO_OPPORTUNITIES[0];
    const assessment = evaluateOpportunityTrust(verifiedOpp);

    expect(assessment.riskLevel).toBe('low_indicators');
    expect(assessment.indicators).toHaveLength(0);
  });
});

describe('API Input & Upload Security Validation', () => {
  it('blocks localhost and private network URLs to prevent SSRF', () => {
    expect(isSafePublicUrl('http://localhost:5173/test')).toBe(false);
    expect(isSafePublicUrl('http://127.0.0.1:8080')).toBe(false);
    expect(isSafePublicUrl('http://192.168.1.10/admin')).toBe(false);
    expect(isSafePublicUrl('https://openciviclabs.example.org/internships')).toBe(true);
  });

  it('validates allowed mime types and rejects unsupported files', () => {
    expect(validateUploadedFile('application/pdf', 'JVBERi0xLjQ=').valid).toBe(true);
    expect(validateUploadedFile('application/x-msdownload', 'TVqQAA==').valid).toBe(false);
  });
});
