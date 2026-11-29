export type AppRole = 'student' | 'mentor' | 'institution' | 'admin';

export type SupportedLanguage = 'en' | 'hi' | 'mr';

export type OpportunityCategory =
  | 'internship'
  | 'scholarship'
  | 'hackathon'
  | 'competition'
  | 'fellowship'
  | 'mentorship'
  | 'free_course'
  | 'apprenticeship'
  | 'student_program';

export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'flagged';

export type EligibilityClassification =
  | 'eligible'
  | 'potentially_eligible'
  | 'incomplete_info'
  | 'ineligible';

export type ApplicationStage =
  | 'saved'
  | 'preparing'
  | 'ready_to_apply'
  | 'applied'
  | 'interview'
  | 'selected'
  | 'rejected'
  | 'withdrawn';

export type RequirementType =
  | 'skill'
  | 'document'
  | 'education_level'
  | 'academic_year'
  | 'graduation_year'
  | 'location'
  | 'gpa'
  | 'age'
  | 'other';

export interface OpportunityRequirement {
  id: string;
  requirementType: RequirementType;
  requirementKey: string;
  requirementValue: string;
  isMandatory: boolean;
  isFixableBeforeDeadline: boolean;
  estimatedPrepHours?: number;
}

export interface Opportunity {
  id: string;
  title: string;
  organizationName: string;
  category: OpportunityCategory;
  description: string;
  eligibilitySummary: string;
  location: string;
  mode: 'remote' | 'onsite' | 'hybrid';
  compensationText: string | null;
  compensationAmount: number | null;
  applicationFee: number;
  isFreeToApply: boolean;
  deadline: string | null;
  officialUrl: string | null;
  contactEmail: string | null;
  applicationInstructions: string | null;
  requiredDocuments: string[];
  requiredSkills: string[];
  requirements: OpportunityRequirement[];
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string | null;
  sourceLabel?: string;
  isDemo?: boolean;
  createdBy?: string;
}

export interface StudentProfile {
  userId: string;
  fullName: string;
  email: string;
  educationLevel: 'high_school' | 'diploma' | 'undergraduate' | 'postgraduate';
  course: string;
  academicYear: number | null;
  graduationYear: number | null;
  locationRegion: string;
  locationState: string;
  skills: string[];
  documentsOwned: string[];
  careerInterests: string[];
  preferredCategories: OpportunityCategory[];
  preferredLanguage: SupportedLanguage;
  dailyStudyMinutes: number;
  learningPreference: 'hands_on' | 'video' | 'reading';
  underservedRegionConsent: boolean;
  scholarshipFinancialTier?: string;
  scholarshipConsentGiven: boolean;
  aiProfileConsentGiven: boolean;
  onboardingCompleted: boolean;
  gpa?: number | null;
}

export interface RequirementMatchItem {
  label: string;
  detail: string;
  requirementType: RequirementType;
  estimatedPrepHours?: number;
}

export interface EligibilityAnalysis {
  opportunityId: string;
  classification: EligibilityClassification;
  skillMatchPercent: number;
  satisfied: RequirementMatchItem[];
  learnableSkillGaps: RequirementMatchItem[];
  missingDocuments: RequirementMatchItem[];
  fixedRestrictions: RequirementMatchItem[];
  unknownRequirements: RequirementMatchItem[];
  remainingDays: number | null;
  estimatedPrepHours: number;
  availableHoursBeforeDeadline: number | null;
  isAchievableBeforeDeadline: boolean;
  explanation: string;
  cautionNotice: string;
}

export interface RoadmapTask {
  id: string;
  dayNumber: number;
  weekNumber: number;
  title: string;
  description: string;
  resourceTitle?: string;
  resourceUrl?: string;
  taskType: 'concept' | 'exercise' | 'mini_project' | 'checklist';
  estimatedMinutes: number;
  isCompleted: boolean;
}

export interface MiniProject {
  title: string;
  description: string;
  deliverables: string[];
  estimatedHours: number;
}

export interface LearningRoadmap {
  id: string;
  opportunityId: string | null;
  title: string;
  dailyMinutes: number;
  targetDeadline: string | null;
  estimatedTotalHours: number;
  missingSkills: string[];
  tasks: RoadmapTask[];
  miniProject: MiniProject;
  disclaimer: string;
  createdAt: string;
  status: 'active' | 'completed' | 'paused';
}

export interface TrustIndicator {
  id: string;
  category:
    | 'missing_org'
    | 'suspicious_fee'
    | 'unrealistic_earnings'
    | 'missing_details'
    | 'expired_deadline'
    | 'unverified_source'
    | 'inconsistent_info'
    | 'sensitive_data_request';
  severity: 'info' | 'warning' | 'high';
  title: string;
  explanation: string;
}

export interface TrustAssessment {
  riskLevel: 'low_indicators' | 'moderate_caution' | 'high_caution' | 'insufficient_evidence';
  scoreLabel: string;
  indicators: TrustIndicator[];
  disclaimer: string;
}

export interface ApplicationChecklistItem {
  id: string;
  title: string;
  isCompleted: boolean;
  category: string;
}

export interface ApplicationRecord {
  id: string;
  opportunityId: string | null;
  title: string;
  organizationName: string;
  category: OpportunityCategory;
  stage: ApplicationStage;
  deadline: string | null;
  notes: string;
  interviewPrepNotes: string;
  checklist: ApplicationChecklistItem[];
  outcomeVoluntarilyReported: boolean;
  updatedAt: string;
}

export interface ExtractedOpportunityFields {
  title: string | null;
  organization: string | null;
  category: OpportunityCategory | null;
  deadline: string | null;
  eligibilityRequirements: string[];
  requiredSkills: string[];
  requiredDocuments: string[];
  applicationFee: number | null;
  feeNotes: string | null;
  applicationInstructions: string | null;
  officialContact: string | null;
  sourceReference: string | null;
  verificationQuestions: string[];
  extractedSummary: string;
}

export interface ScanRecord {
  id: string;
  createdAt: string;
  sourceLabel: string;
  sourceExcerpt: string;
  extracted: ExtractedOpportunityFields;
  trustAssessment: TrustAssessment;
  isDemoPreview?: boolean;
}

export interface MentorAvailabilitySlot {
  id: string;
  dayLabel: string;
  timeRange: string;
  timezone: string;
  isActive: boolean;
}

export interface MentorProfile {
  userId: string;
  fullName: string;
  headline: string;
  bio: string;
  organizationName: string;
  expertise: string[];
  languages: SupportedLanguage[];
  verificationStatus: VerificationStatus;
  availability: MentorAvailabilitySlot[];
}

export interface MentorshipRequest {
  id: string;
  studentId: string;
  studentName: string;
  mentorId: string;
  mentorName: string;
  topic: string;
  message: string;
  slotLabel: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  mentorFeedback?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: 'deadline' | 'roadmap' | 'mentorship' | 'verification' | 'system';
  linkUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export interface OpportunityReport {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  reporterName: string;
  reason: string;
  details: string;
  riskFlags: string[];
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  resolutionNotes?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorLabel: string;
  action: string;
  targetTable: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface ResumeData {
  template: 'modern' | 'academic' | 'compact';
  fullName: string;
  email: string;
  phone: string;
  location: string;
  links: string;
  summary: string;
  education: Array<{
    institution: string;
    degree: string;
    period: string;
    details: string;
  }>;
  skills: string[];
  projects: Array<{
    title: string;
    techStack: string;
    description: string;
  }>;
  experience: Array<{
    role: string;
    organization: string;
    period: string;
    description: string;
  }>;
  certifications: string[];
  achievements: string[];
}
