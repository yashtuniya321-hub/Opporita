import { Badge } from '@/components/ui/badge';
import type { EligibilityClassification, VerificationStatus } from '@/types/domain';
import { CheckCircle2, Clock, HelpCircle, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';

export function EligibilityBadge({ classification }: { classification: EligibilityClassification }) {
  switch (classification) {
    case 'eligible':
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          Eligible (based on info)
        </Badge>
      );
    case 'potentially_eligible':
      return (
        <Badge variant="teal">
          <Clock className="h-3 w-3" />
          Potentially eligible after prep
        </Badge>
      );
    case 'incomplete_info':
      return (
        <Badge variant="warning">
          <HelpCircle className="h-3 w-3" />
          Eligibility info incomplete
        </Badge>
      );
    case 'ineligible':
      return (
        <Badge variant="danger">
          <XCircle className="h-3 w-3" />
          Currently ineligible
        </Badge>
      );
  }
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  switch (status) {
    case 'verified':
      return (
        <Badge variant="success">
          <ShieldCheck className="h-3 w-3" />
          Verified
        </Badge>
      );
    case 'pending':
      return (
        <Badge variant="warning">
          <Clock className="h-3 w-3" />
          Pending Verification
        </Badge>
      );
    case 'flagged':
      return (
        <Badge variant="danger">
          <ShieldAlert className="h-3 w-3" />
          Flagged / Caution
        </Badge>
      );
    case 'rejected':
      return (
        <Badge variant="muted">
          <XCircle className="h-3 w-3" />
          Rejected
        </Badge>
      );
  }
}
