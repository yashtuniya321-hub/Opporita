import type { Opportunity, TrustAssessment, TrustIndicator } from '@/types/domain';
import { daysUntilDeadline } from '@/lib/utils';

const FREE_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'rediffmail.com'];

const UNREALISTIC_PATTERNS = [
  /guaranteed\s+(job|placement|income|selection)/i,
  /earn\s*(₹|\$|rs\.?)\s*\d{2,3},?\d{3}\s*(per\s*(day|week)|daily|weekly)/i,
  /no\s+skills?\s+required.*high\s+pay/i,
  /100%\s*(money\s*back|placement|guarantee)/i,
];

const SENSITIVE_DATA_PATTERNS = [
  /aadhaar/i,
  /pan\s*card/i,
  /bank\s*(pin|otp|password|cvv)/i,
  /debit\s*card|credit\s*card\s*number/i,
  /passport\s*scan\s*before\s*selection/i,
];

export function evaluateOpportunityTrust(opportunity: Partial<Opportunity>): TrustAssessment {
  const indicators: TrustIndicator[] = [];
  const combinedText = `${opportunity.description ?? ''} ${opportunity.applicationInstructions ?? ''} ${opportunity.compensationText ?? ''} ${(opportunity.requiredDocuments ?? []).join(' ')}`;

  // 1. Missing official organization information
  if (!opportunity.organizationName?.trim() || (!opportunity.officialUrl?.trim() && !opportunity.contactEmail?.trim())) {
    indicators.push({
      id: 'missing_org',
      category: 'missing_org',
      severity: 'warning',
      title: 'Missing Official Organization Contact or URL',
      explanation: 'No official website URL or institutional contact address is present to independently verify the host.',
    });
  }

  // 2. Suspicious registration fees
  if ((opportunity.applicationFee ?? 0) > 0) {
    const isInternshipOrScholarship =
      opportunity.category === 'internship' ||
      opportunity.category === 'scholarship' ||
      opportunity.category === 'fellowship';
    indicators.push({
      id: 'suspicious_fee',
      category: 'suspicious_fee',
      severity: isInternshipOrScholarship ? 'high' : 'warning',
      title: `Application / Registration Fee Detected (${opportunity.applicationFee})`,
      explanation: isInternshipOrScholarship
        ? 'Legitimate internships, scholarships, and fellowships rarely charge upfront registration fees. Verify carefully before paying anything.'
        : 'A fee is listed. Confirm payment goes strictly to a verified institutional portal.',
    });
  }

  // 3. Unrealistic earning promises
  if (UNREALISTIC_PATTERNS.some((re) => re.test(combinedText))) {
    indicators.push({
      id: 'unrealistic_earnings',
      category: 'unrealistic_earnings',
      severity: 'high',
      title: 'Unrealistic Earning or Placement Promise',
      explanation: 'The listing text uses guaranteed selection or unusually high daily/weekly payout phrasing often seen in misleading offers.',
    });
  }

  // 4. Missing application details
  if (!opportunity.applicationInstructions?.trim() || !opportunity.deadline) {
    indicators.push({
      id: 'missing_details',
      category: 'missing_details',
      severity: 'info',
      title: 'Incomplete Application Instructions or Deadline',
      explanation: 'Clear application steps or an explicit deadline are missing. Confirm details on the official source.',
    });
  }

  // 5. Expired deadline
  const days = daysUntilDeadline(opportunity.deadline);
  if (days !== null && days < 0) {
    indicators.push({
      id: 'expired_deadline',
      category: 'expired_deadline',
      severity: 'warning',
      title: 'Deadline Has Passed',
      explanation: `The listed deadline expired ${Math.abs(days)} day(s) ago.`,
    });
  }

  // 6. Unverified source
  if (opportunity.verificationStatus !== 'verified') {
    indicators.push({
      id: 'unverified_source',
      category: 'unverified_source',
      severity: 'warning',
      title: 'Not Yet Verified by PathBridge',
      explanation: 'This opportunity has not completed authorized verification. Treat links and claims cautiously until verified.',
    });
  }

  // 7. Inconsistent organization information (e.g. free webmail for an organization claiming institutional status)
  if (opportunity.contactEmail) {
    const emailDomain = opportunity.contactEmail.split('@')[1]?.toLowerCase() ?? '';
    if (FREE_EMAIL_DOMAINS.includes(emailDomain)) {
      indicators.push({
        id: 'inconsistent_info',
        category: 'inconsistent_info',
        severity: 'warning',
        title: 'Free Webmail Contact Address',
        explanation: `Contact uses "${emailDomain}" rather than an official organizational domain.`,
      });
    } else if (opportunity.officialUrl) {
      try {
        const urlHost = new URL(opportunity.officialUrl).hostname.toLowerCase().replace(/^www\./, '');
        if (emailDomain && !urlHost.includes(emailDomain) && !emailDomain.includes(urlHost)) {
          indicators.push({
            id: 'inconsistent_info',
            category: 'inconsistent_info',
            severity: 'warning',
            title: 'Domain Mismatch Between URL and Contact Email',
            explanation: `Website domain (${urlHost}) does not match contact email domain (${emailDomain}).`,
          });
        }
      } catch {
        indicators.push({
          id: 'inconsistent_info',
          category: 'inconsistent_info',
          severity: 'warning',
          title: 'Malformed Official URL',
          explanation: 'The provided official URL is not formatted as a valid web address.',
        });
      }
    }
  }

  // 8. Requests for unnecessary sensitive information
  if (SENSITIVE_DATA_PATTERNS.some((re) => re.test(combinedText))) {
    indicators.push({
      id: 'sensitive_data_request',
      category: 'sensitive_data_request',
      severity: 'high',
      title: 'Requests Sensitive Personal or Financial Identifiers',
      explanation: 'Mentions Aadhaar/PAN/banking credentials upfront. Legitimate student applications should not require banking PINs/OTPs or full ID scans prior to verification.',
    });
  }

  const highCount = indicators.filter((i) => i.severity === 'high').length;
  const warnCount = indicators.filter((i) => i.severity === 'warning').length;

  let riskLevel: TrustAssessment['riskLevel'] = 'low_indicators';
  let scoreLabel = 'Low risk indicators observed';

  if (highCount >= 1 || warnCount >= 3) {
    riskLevel = 'high_caution';
    scoreLabel = 'High caution — multiple risk indicators';
  } else if (warnCount >= 1) {
    riskLevel = 'moderate_caution';
    scoreLabel = 'Moderate caution — verify missing details';
  } else if (!opportunity.officialUrl && !opportunity.organizationName) {
    riskLevel = 'insufficient_evidence';
    scoreLabel = 'Insufficient evidence to assess';
  }

  return {
    riskLevel,
    scoreLabel,
    indicators,
    disclaimer:
      'PathBridge Trust Checker surfaces observable evidence and risk flags. It never guarantees an opportunity is 100% safe or proves fraud without human review.',
  };
}
