import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  DEMO_APPLICATIONS,
  DEMO_AUDIT_LOGS,
  DEMO_MENTORS,
  DEMO_MENTORSHIP_REQUESTS,
  DEMO_NOTIFICATIONS,
  DEMO_OPPORTUNITIES,
  DEMO_REPORTS,
  DEMO_RESUME_DATA,
  DEMO_STUDENT_PROFILE,
} from '@/data/demoData';
import { analyzeOpportunityEligibility, generatePreparationRoadmap, recalculateRoadmapSchedule } from '@/lib/engines/reverseOpportunityEngine';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { generateId } from '@/lib/utils';
import type {
  AppRole,
  ApplicationRecord,
  ApplicationStage,
  AuditLogEntry,
  EligibilityAnalysis,
  LearningRoadmap,
  MentorProfile,
  MentorshipRequest,
  NotificationItem,
  Opportunity,
  OpportunityReport,
  ResumeData,
  ScanRecord,
  StudentProfile,
  SupportedLanguage,
  VerificationStatus,
} from '@/types/domain';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

interface ApiHealth {
  geminiConfigured: boolean;
  supabaseAdminConfigured: boolean;
}

interface DemoPersistedState {
  activeRole: AppRole;
  student: StudentProfile;
  opportunities: Opportunity[];
  savedOpportunityIds: string[];
  applications: ApplicationRecord[];
  roadmaps: LearningRoadmap[];
  scans: ScanRecord[];
  mentors: MentorProfile[];
  mentorshipRequests: MentorshipRequest[];
  notifications: NotificationItem[];
  reports: OpportunityReport[];
  auditLogs: AuditLogEntry[];
  resume: ResumeData;
}

const DEMO_STORAGE_KEY = 'pathbridge_demo_v1';

function buildInitialDemoState(): DemoPersistedState {
  const defaultOpp = DEMO_OPPORTUNITIES[0];
  const initialAnalysis = analyzeOpportunityEligibility(DEMO_STUDENT_PROFILE, defaultOpp);
  const initialRoadmap = generatePreparationRoadmap(DEMO_STUDENT_PROFILE, defaultOpp, initialAnalysis);
  return {
    activeRole: 'student',
    student: DEMO_STUDENT_PROFILE,
    opportunities: DEMO_OPPORTUNITIES,
    savedOpportunityIds: ['opp-demo-frontend-intern', 'opp-demo-scholarship-stem'],
    applications: DEMO_APPLICATIONS,
    roadmaps: [initialRoadmap],
    scans: [],
    mentors: DEMO_MENTORS,
    mentorshipRequests: DEMO_MENTORSHIP_REQUESTS,
    notifications: DEMO_NOTIFICATIONS,
    reports: DEMO_REPORTS,
    auditLogs: DEMO_AUDIT_LOGS,
    resume: DEMO_RESUME_DATA,
  };
}

function loadDemoState(): DemoPersistedState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return buildInitialDemoState();
    const parsed = JSON.parse(raw) as DemoPersistedState;
    if (!parsed.student || !Array.isArray(parsed.opportunities)) {
      return buildInitialDemoState();
    }
    return parsed;
  } catch {
    return buildInitialDemoState();
  }
}

interface AppContextValue {
  loading: boolean;
  isSupabaseReady: boolean;
  apiHealth: ApiHealth;
  user: User | null;
  demoMode: boolean;
  roles: AppRole[];
  activeRole: AppRole;
  setDemoRole: (role: AppRole) => void;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  resetDemoState: () => void;

  // Accessibility & UI prefs
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  darkMode: boolean;
  setDarkMode: (v: boolean) => void;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;
  lowBandwidth: boolean;
  setLowBandwidth: (v: boolean) => void;

  // Domain state
  student: StudentProfile;
  updateStudentProfile: (patch: Partial<StudentProfile>) => Promise<void>;
  deleteStudentAccountData: () => Promise<void>;
  opportunities: Opportunity[];
  eligibilityMap: Record<string, EligibilityAnalysis>;
  savedOpportunityIds: string[];
  toggleSaveOpportunity: (opportunityId: string) => Promise<void>;
  applications: ApplicationRecord[];
  createApplicationFromOpportunity: (opp: Opportunity, stage?: ApplicationStage) => Promise<ApplicationRecord>;
  updateApplication: (id: string, patch: Partial<ApplicationRecord>) => Promise<void>;
  toggleChecklistItem: (applicationId: string, itemId: string) => Promise<void>;
  addChecklistItem: (applicationId: string, title: string) => Promise<void>;
  roadmaps: LearningRoadmap[];
  createRoadmapForOpportunity: (opp: Opportunity, dailyMinutes?: number) => Promise<LearningRoadmap | null>;
  toggleRoadmapTask: (roadmapId: string, taskId: string) => Promise<void>;
  adjustRoadmapDailyMinutes: (roadmapId: string, newMinutes: number) => Promise<void>;
  scans: ScanRecord[];
  addScanRecord: (scan: ScanRecord) => void;
  mentors: MentorProfile[];
  mentorshipRequests: MentorshipRequest[];
  createMentorshipRequest: (req: Omit<MentorshipRequest, 'id' | 'status' | 'createdAt' | 'studentId' | 'studentName'>) => Promise<void>;
  respondMentorshipRequest: (id: string, status: 'approved' | 'rejected', feedback?: string) => Promise<void>;
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  reports: OpportunityReport[];
  submitOpportunityReport: (opp: Opportunity, reason: string, details: string, riskFlags: string[]) => Promise<void>;
  auditLogs: AuditLogEntry[];
  resume: ResumeData;
  updateResume: (next: ResumeData) => void;

  // Institution & Admin operations
  publishOpportunity: (opp: Omit<Opportunity, 'id' | 'verificationStatus' | 'lastVerifiedAt'>) => Promise<void>;
  adminVerifyOpportunity: (opportunityId: string, status: VerificationStatus) => Promise<void>;
  adminVerifyMentor: (mentorId: string, status: VerificationStatus) => Promise<void>;
  adminResolveReport: (reportId: string, status: 'resolved' | 'dismissed', notes: string) => Promise<void>;

  // Auth actions
  signOut: () => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const EMPTY_STUDENT: StudentProfile = {
  userId: '',
  fullName: '',
  email: '',
  educationLevel: 'undergraduate',
  course: '',
  academicYear: 1,
  graduationYear: 2028,
  locationRegion: '',
  locationState: '',
  skills: [],
  documentsOwned: [],
  careerInterests: [],
  preferredCategories: [],
  preferredLanguage: 'en',
  dailyStudyMinutes: 60,
  learningPreference: 'hands_on',
  underservedRegionConsent: false,
  scholarshipConsentGiven: false,
  aiProfileConsentGiven: false,
  onboardingCompleted: false,
  gpa: null,
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(() => localStorage.getItem('pathbridge_active_mode') === 'demo');
  const [demoState, setDemoState] = useState<DemoPersistedState>(loadDemoState);
  const [liveRoles, setLiveRoles] = useState<AppRole[]>(['student']);
  const [liveStudent, setLiveStudent] = useState<StudentProfile>(EMPTY_STUDENT);
  const [liveOpportunities, setLiveOpportunities] = useState<Opportunity[]>([]);
  const [liveSavedIds, setLiveSavedIds] = useState<string[]>([]);
  const [liveApplications, setLiveApplications] = useState<ApplicationRecord[]>([]);
  const [liveRoadmaps, setLiveRoadmaps] = useState<LearningRoadmap[]>([]);
  const [liveScans, setLiveScans] = useState<ScanRecord[]>([]);
  const [liveMentors, setLiveMentors] = useState<MentorProfile[]>([]);
  const [liveMentorshipRequests, setLiveMentorshipRequests] = useState<MentorshipRequest[]>([]);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [liveReports, setLiveReports] = useState<OpportunityReport[]>([]);
  const [liveAuditLogs] = useState<AuditLogEntry[]>([]);
  const [liveResume, setLiveResume] = useState<ResumeData>(DEMO_RESUME_DATA);

  const [language, setLanguage] = useState<SupportedLanguage>(
    () => (localStorage.getItem('pathbridge_lang') as SupportedLanguage) || 'en'
  );
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('pathbridge_dark') === 'true');
  const [highContrast, setHighContrast] = useState(() => localStorage.getItem('pathbridge_hc') === 'true');
  const [lowBandwidth, setLowBandwidth] = useState(() => localStorage.getItem('pathbridge_lb') === 'true');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [apiHealth, setApiHealth] = useState<ApiHealth>({
    geminiConfigured: false,
    supabaseAdminConfigured: false,
  });

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Apply root accessibility classes
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', darkMode);
    root.classList.toggle('high-contrast', highContrast);
    root.classList.toggle('low-bandwidth', lowBandwidth);
    localStorage.setItem('pathbridge_dark', String(darkMode));
    localStorage.setItem('pathbridge_hc', String(highContrast));
    localStorage.setItem('pathbridge_lb', String(lowBandwidth));
    localStorage.setItem('pathbridge_lang', language);
  }, [darkMode, highContrast, lowBandwidth, language]);

  // Persist demo state
  useEffect(() => {
    if (demoMode) {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoState));
    }
  }, [demoMode, demoState]);

  // Check API health
  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setApiHealth({
            geminiConfigured: Boolean(data.geminiConfigured),
            supabaseAdminConfigured: Boolean(data.supabaseAdminConfigured),
          });
        }
      })
      .catch(() => {
        // Ignore if offline
      });
  }, []);

  const loadLiveUserData = useCallback(async (uid: string, email: string) => {
    if (!supabase) return;
    try {
      const [
        { data: profileData },
        { data: spData },
        { data: rolesData },
        { data: oppData },
        { data: savedData },
        { data: appData },
        { data: roadmapData },
        { data: mentorData },
        { data: notifData },
      ] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
        supabase.from('student_profiles').select('*').eq('user_id', uid).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', uid),
        supabase.from('opportunities').select('*, opportunity_requirements(*)').order('deadline', { ascending: true }),
        supabase.from('saved_opportunities').select('opportunity_id').eq('user_id', uid),
        supabase.from('applications').select('*, application_checklists(*)').eq('student_id', uid).order('updated_at', { ascending: false }),
        supabase.from('learning_roadmaps').select('*, roadmap_tasks(*)').eq('student_id', uid).order('created_at', { ascending: false }),
        supabase.from('mentor_profiles').select('*, profiles(full_name), mentor_availability(*)'),
        supabase.from('notifications').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(20),
      ]);

      const fetchedRoles = (rolesData ?? []).map((r) => r.role as AppRole);
      setLiveRoles(fetchedRoles.length ? fetchedRoles : ['student']);

      const resumeJson = (spData?.resume_data ?? {}) as Partial<ResumeData>;
      setLiveStudent({
        userId: uid,
        fullName: profileData?.full_name || '',
        email: profileData?.email || email,
        educationLevel: spData?.education_level || 'undergraduate',
        course: spData?.course || '',
        academicYear: spData?.academic_year ?? 1,
        graduationYear: spData?.graduation_year ?? 2028,
        locationRegion: spData?.location_region || '',
        locationState: spData?.location_state || '',
        skills: (resumeJson.skills as string[]) ?? [],
        documentsOwned: [],
        careerInterests: spData?.career_interests ?? [],
        preferredCategories: spData?.preferred_categories ?? [],
        preferredLanguage: (profileData?.preferred_language as SupportedLanguage) || 'en',
        dailyStudyMinutes: spData?.daily_study_minutes ?? 60,
        learningPreference: spData?.learning_preference || 'hands_on',
        underservedRegionConsent: Boolean(spData?.underserved_region_consent),
        scholarshipFinancialTier: spData?.scholarship_financial_tier ?? undefined,
        scholarshipConsentGiven: Boolean(spData?.scholarship_consent_at),
        aiProfileConsentGiven: true,
        onboardingCompleted: Boolean(spData?.onboarding_completed),
      });

      if (oppData) {
        setLiveOpportunities(
          oppData.map((o) => ({
            id: o.id,
            title: o.title,
            organizationName: o.organization_name,
            category: o.category,
            description: o.description,
            eligibilitySummary: o.eligibility_summary,
            location: o.location,
            mode: o.mode,
            compensationText: o.compensation_text,
            compensationAmount: o.compensation_amount,
            applicationFee: Number(o.application_fee ?? 0),
            isFreeToApply: Boolean(o.is_free_to_apply),
            deadline: o.deadline,
            officialUrl: o.official_url,
            contactEmail: o.contact_email,
            applicationInstructions: o.application_instructions,
            requiredDocuments: o.required_documents ?? [],
            requiredSkills: (o.opportunity_requirements ?? [])
              .filter((r: { requirement_type: string }) => r.requirement_type === 'skill')
              .map((r: { requirement_value: string }) => r.requirement_value),
            requirements: (o.opportunity_requirements ?? []).map((r: Record<string, unknown>) => ({
              id: String(r.id),
              requirementType: r.requirement_type,
              requirementKey: String(r.requirement_key),
              requirementValue: String(r.requirement_value),
              isMandatory: Boolean(r.is_mandatory),
              isFixableBeforeDeadline: Boolean(r.is_fixable_before_deadline),
              estimatedPrepHours: r.estimated_prep_hours ? Number(r.estimated_prep_hours) : undefined,
            })),
            verificationStatus: o.verification_status,
            lastVerifiedAt: o.last_verified_at,
            isDemo: Boolean(o.is_demo),
            createdBy: o.created_by,
          }))
        );
      }

      setLiveSavedIds((savedData ?? []).map((s) => s.opportunity_id));

      if (appData) {
        setLiveApplications(
          appData.map((a) => ({
            id: a.id,
            opportunityId: a.opportunity_id,
            title: a.custom_title || 'Tracked Opportunity',
            organizationName: a.custom_org || 'Organization',
            category: 'internship',
            stage: a.stage,
            deadline: a.deadline,
            notes: a.notes ?? '',
            interviewPrepNotes: a.interview_prep_notes ?? '',
            checklist: (a.application_checklists ?? []).map((c: Record<string, unknown>) => ({
              id: String(c.id),
              title: String(c.title),
              isCompleted: Boolean(c.is_completed),
              category: String(c.category ?? 'general'),
            })),
            outcomeVoluntarilyReported: Boolean(a.outcome_voluntarily_reported),
            updatedAt: a.updated_at,
          }))
        );
      }

      if (roadmapData) {
        setLiveRoadmaps(
          roadmapData.map((r) => ({
            id: r.id,
            opportunityId: r.opportunity_id,
            title: r.title,
            dailyMinutes: r.daily_minutes,
            targetDeadline: r.target_deadline,
            estimatedTotalHours: Number(r.estimated_total_hours ?? 0),
            missingSkills: [],
            tasks: (r.roadmap_tasks ?? []).map((t: Record<string, unknown>) => ({
              id: String(t.id),
              dayNumber: Number(t.day_number),
              weekNumber: Number(t.week_number),
              title: String(t.title),
              description: String(t.description ?? ''),
              resourceTitle: t.resource_title ? String(t.resource_title) : undefined,
              resourceUrl: t.resource_url ? String(t.resource_url) : undefined,
              taskType: t.task_type as LearningRoadmap['tasks'][0]['taskType'],
              estimatedMinutes: Number(t.estimated_minutes ?? 30),
              isCompleted: Boolean(t.is_completed),
            })),
            miniProject: r.mini_project ?? {
              title: 'Portfolio Mini-Project',
              description: 'Build and document a practical artifact.',
              deliverables: [],
              estimatedHours: 4,
            },
            disclaimer:
              'Preparation durations are estimates based on your daily study schedule and do not guarantee shortlisting or selection.',
            createdAt: r.created_at,
            status: r.status,
          }))
        );
      }

      if (mentorData) {
        setLiveMentors(
          mentorData.map((m) => ({
            userId: m.user_id,
            fullName: m.profiles?.full_name || 'Mentor',
            headline: m.headline,
            bio: m.bio,
            organizationName: m.organization_name,
            expertise: m.expertise ?? [],
            languages: (m.languages ?? ['en']) as SupportedLanguage[],
            verificationStatus: m.verification_status,
            availability: (m.mentor_availability ?? []).map((av: Record<string, unknown>) => ({
              id: String(av.id),
              dayLabel: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][Number(av.day_of_week ?? 0)] ?? 'Flexible',
              timeRange: `${av.start_time} – ${av.end_time}`,
              timezone: String(av.timezone ?? 'IST'),
              isActive: Boolean(av.is_active),
            })),
          }))
        );
      }

      if (notifData) {
        setLiveNotifications(
          notifData.map((n) => ({
            id: n.id,
            title: n.title,
            body: n.body,
            type: n.notification_type,
            linkUrl: n.link_url,
            isRead: Boolean(n.is_read),
            createdAt: n.created_at,
          }))
        );
      }
    } catch (err) {
      console.error('Failed loading Supabase data:', err);
    }
  }, []);

  // Initialize Supabase Auth Listener
  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        setDemoMode(false);
        localStorage.setItem('pathbridge_active_mode', 'live');
        loadLiveUserData(sessionUser.id, sessionUser.email ?? '').finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        setDemoMode(false);
        localStorage.setItem('pathbridge_active_mode', 'live');
        loadLiveUserData(nextUser.id, nextUser.email ?? '');
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadLiveUserData]);

  const enterDemoMode = useCallback(() => {
    localStorage.setItem('pathbridge_active_mode', 'demo');
    setDemoMode(true);
    pushToast({
      title: 'Hackathon Demo Mode Active',
      description: 'Exploring isolated sample workspace for 1st-year CS student Aarav Kulkarni.',
      variant: 'default',
    });
  }, [pushToast]);

  const exitDemoMode = useCallback(() => {
    localStorage.removeItem('pathbridge_active_mode');
    setDemoMode(false);
  }, []);

  const resetDemoState = useCallback(() => {
    const fresh = buildInitialDemoState();
    setDemoState(fresh);
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    pushToast({ title: 'Demo workspace reset', description: 'Restored initial 10-step hackathon scenario.', variant: 'success' });
  }, [pushToast]);

  const setDemoRole = useCallback((role: AppRole) => {
    if (!demoMode) return;
    setDemoState((prev) => ({ ...prev, activeRole: role }));
    pushToast({ title: `Demo Role Switched: ${role.toUpperCase()}`, variant: 'default' });
  }, [demoMode, pushToast]);

  const student = demoMode ? demoState.student : liveStudent;
  const opportunities = demoMode ? demoState.opportunities : liveOpportunities;
  const savedOpportunityIds = demoMode ? demoState.savedOpportunityIds : liveSavedIds;
  const applications = demoMode ? demoState.applications : liveApplications;
  const roadmaps = demoMode ? demoState.roadmaps : liveRoadmaps;
  const scans = demoMode ? demoState.scans : liveScans;
  const mentors = demoMode ? demoState.mentors : liveMentors;
  const mentorshipRequests = demoMode ? demoState.mentorshipRequests : liveMentorshipRequests;
  const notifications = demoMode ? demoState.notifications : liveNotifications;
  const reports = demoMode ? demoState.reports : liveReports;
  const auditLogs = demoMode ? demoState.auditLogs : liveAuditLogs;
  const resume = demoMode ? demoState.resume : liveResume;
  const roles: AppRole[] = demoMode ? [demoState.activeRole, 'student', 'mentor', 'institution', 'admin'] : liveRoles;
  const activeRole: AppRole = demoMode ? demoState.activeRole : liveRoles[0] ?? 'student';

  const eligibilityMap = useMemo(() => {
    const map: Record<string, EligibilityAnalysis> = {};
    for (const opp of opportunities) {
      map[opp.id] = analyzeOpportunityEligibility(student, opp);
    }
    return map;
  }, [opportunities, student]);

  const updateStudentProfile = useCallback(
    async (patch: Partial<StudentProfile>) => {
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          student: { ...prev.student, ...patch },
        }));
        pushToast({ title: 'Profile updated (Demo Mode)', variant: 'success' });
        return;
      }
      if (!supabase || !user) return;
      const merged = { ...liveStudent, ...patch };
      setLiveStudent(merged);
      await supabase
        .from('profiles')
        .update({ full_name: merged.fullName, preferred_language: merged.preferredLanguage })
        .eq('id', user.id);
      await supabase
        .from('student_profiles')
        .upsert({
          user_id: user.id,
          education_level: merged.educationLevel,
          course: merged.course,
          academic_year: merged.academicYear,
          graduation_year: merged.graduationYear,
          location_region: merged.locationRegion,
          location_state: merged.locationState,
          career_interests: merged.careerInterests,
          preferred_categories: merged.preferredCategories,
          daily_study_minutes: merged.dailyStudyMinutes,
          learning_preference: merged.learningPreference,
          underserved_region_consent: merged.underservedRegionConsent,
          scholarship_financial_tier: merged.scholarshipConsentGiven ? merged.scholarshipFinancialTier ?? null : null,
          scholarship_consent_at: merged.scholarshipConsentGiven ? new Date().toISOString() : null,
          onboarding_completed: merged.onboardingCompleted,
          resume_data: { skills: merged.skills },
        });
      pushToast({ title: 'Profile saved to Supabase', variant: 'success' });
    },
    [demoMode, liveStudent, pushToast, user]
  );

  const deleteStudentAccountData = useCallback(async () => {
    if (demoMode) {
      resetDemoState();
      return;
    }
    if (!supabase || !user) return;
    await Promise.all([
      supabase.from('applications').delete().eq('student_id', user.id),
      supabase.from('learning_roadmaps').delete().eq('student_id', user.id),
      supabase.from('saved_opportunities').delete().eq('user_id', user.id),
      supabase.from('student_profiles').update({
        course: '',
        location_region: '',
        location_state: '',
        career_interests: [],
        scholarship_financial_tier: null,
        scholarship_consent_at: null,
        underserved_region_consent: false,
        onboarding_completed: false,
        resume_data: {},
      }).eq('user_id', user.id),
    ]);
    setLiveStudent({ ...EMPTY_STUDENT, userId: user.id, email: user.email ?? '' });
    setLiveApplications([]);
    setLiveRoadmaps([]);
    setLiveSavedIds([]);
    pushToast({ title: 'Student profile data cleared', variant: 'warning' });
  }, [demoMode, pushToast, resetDemoState, user]);

  const toggleSaveOpportunity = useCallback(
    async (opportunityId: string) => {
      const exists = savedOpportunityIds.includes(opportunityId);
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          savedOpportunityIds: exists
            ? prev.savedOpportunityIds.filter((id) => id !== opportunityId)
            : [...prev.savedOpportunityIds, opportunityId],
        }));
        pushToast({ title: exists ? 'Removed from saved' : 'Opportunity saved', variant: 'default' });
        return;
      }
      if (!supabase || !user) return;
      if (exists) {
        await supabase.from('saved_opportunities').delete().eq('user_id', user.id).eq('opportunity_id', opportunityId);
        setLiveSavedIds((prev) => prev.filter((id) => id !== opportunityId));
      } else {
        await supabase.from('saved_opportunities').insert({ user_id: user.id, opportunity_id: opportunityId });
        setLiveSavedIds((prev) => [...prev, opportunityId]);
      }
    },
    [demoMode, pushToast, savedOpportunityIds, user]
  );

  const createApplicationFromOpportunity = useCallback(
    async (opp: Opportunity, stage: ApplicationStage = 'saved'): Promise<ApplicationRecord> => {
      const existing = applications.find((a) => a.opportunityId === opp.id);
      if (existing) {
        pushToast({ title: 'Already in Application Tracker', description: existing.title });
        return existing;
      }

      const newApp: ApplicationRecord = {
        id: generateId('app'),
        opportunityId: opp.id,
        title: opp.title,
        organizationName: opp.organizationName,
        category: opp.category,
        stage,
        deadline: opp.deadline,
        notes: '',
        interviewPrepNotes: '',
        checklist: [
          ...opp.requiredDocuments.map((doc) => ({
            id: generateId('chk'),
            title: `Prepare ${doc}`,
            isCompleted: false,
            category: 'document',
          })),
          {
            id: generateId('chk'),
            title: 'Verify official eligibility & deadline',
            isCompleted: false,
            category: 'verification',
          },
          {
            id: generateId('chk'),
            title: 'Submit final application',
            isCompleted: false,
            category: 'submission',
          },
        ],
        outcomeVoluntarilyReported: false,
        updatedAt: new Date().toISOString(),
      };

      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          applications: [newApp, ...prev.applications],
        }));
        pushToast({ title: 'Added to Application Tracker', description: opp.title, variant: 'success' });
        return newApp;
      }

      if (supabase && user) {
        const { data, error } = await supabase
          .from('applications')
          .insert({
            student_id: user.id,
            opportunity_id: opp.id.startsWith('opp-') ? null : opp.id,
            custom_title: opp.title,
            custom_org: opp.organizationName,
            stage,
            deadline: opp.deadline,
          })
          .select()
          .single();
        if (!error && data) {
          newApp.id = data.id;
          for (const item of newApp.checklist) {
            await supabase.from('application_checklists').insert({
              application_id: data.id,
              title: item.title,
              category: item.category,
            });
          }
          setLiveApplications((prev) => [newApp, ...prev]);
          pushToast({ title: 'Application saved to Supabase', variant: 'success' });
        }
      }
      return newApp;
    },
    [applications, demoMode, pushToast, user]
  );

  const updateApplication = useCallback(
    async (id: string, patch: Partial<ApplicationRecord>) => {
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          applications: prev.applications.map((a) =>
            a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a
          ),
        }));
        return;
      }
      setLiveApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a))
      );
      if (supabase && user) {
        await supabase
          .from('applications')
          .update({
            stage: patch.stage,
            notes: patch.notes,
            interview_prep_notes: patch.interviewPrepNotes,
            outcome_voluntarily_reported: patch.outcomeVoluntarilyReported,
          })
          .eq('id', id)
          .eq('student_id', user.id);
      }
    },
    [demoMode, user]
  );

  const toggleChecklistItem = useCallback(
    async (applicationId: string, itemId: string) => {
      const toggle = (list: ApplicationRecord[]) =>
        list.map((a) =>
          a.id === applicationId
            ? {
                ...a,
                checklist: a.checklist.map((c) => (c.id === itemId ? { ...c, isCompleted: !c.isCompleted } : c)),
              }
            : a
        );
      if (demoMode) {
        setDemoState((prev) => ({ ...prev, applications: toggle(prev.applications) }));
        return;
      }
      setLiveApplications(toggle);
    },
    [demoMode]
  );

  const addChecklistItem = useCallback(
    async (applicationId: string, title: string) => {
      if (!title.trim()) return;
      const newItem = { id: generateId('chk'), title: title.trim(), isCompleted: false, category: 'custom' };
      const append = (list: ApplicationRecord[]) =>
        list.map((a) => (a.id === applicationId ? { ...a, checklist: [...a.checklist, newItem] } : a));
      if (demoMode) {
        setDemoState((prev) => ({ ...prev, applications: append(prev.applications) }));
        return;
      }
      setLiveApplications(append);
    },
    [demoMode]
  );

  const createRoadmapForOpportunity = useCallback(
    async (opp: Opportunity, dailyMinutes?: number): Promise<LearningRoadmap | null> => {
      const analysis = eligibilityMap[opp.id] ?? analyzeOpportunityEligibility(student, opp);
      if (analysis.classification === 'ineligible' && analysis.fixedRestrictions.length > 0) {
        pushToast({
          title: 'Cannot generate roadmap for fixed restriction',
          description: analysis.fixedRestrictions[0].detail,
          variant: 'warning',
        });
        return null;
      }
      const generated = generatePreparationRoadmap(student, opp, analysis, dailyMinutes);
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          roadmaps: [generated, ...prev.roadmaps.filter((r) => r.opportunityId !== opp.id)],
        }));
        pushToast({ title: 'Preparation roadmap generated', description: generated.title, variant: 'success' });
        return generated;
      }
      if (supabase && user) {
        const { data } = await supabase
          .from('learning_roadmaps')
          .insert({
            student_id: user.id,
            opportunity_id: opp.id.startsWith('opp-') ? null : opp.id,
            title: generated.title,
            daily_minutes: generated.dailyMinutes,
            target_deadline: generated.targetDeadline,
            estimated_total_hours: generated.estimatedTotalHours,
            mini_project: generated.miniProject,
          })
          .select()
          .single();
        if (data) {
          generated.id = data.id;
          for (const task of generated.tasks) {
            await supabase.from('roadmap_tasks').insert({
              roadmap_id: data.id,
              day_number: task.dayNumber,
              week_number: task.weekNumber,
              title: task.title,
              description: task.description,
              resource_title: task.resourceTitle,
              resource_url: task.resourceUrl,
              task_type: task.taskType,
              estimated_minutes: task.estimatedMinutes,
            });
          }
        }
      }
      setLiveRoadmaps((prev) => [generated, ...prev]);
      pushToast({ title: 'Preparation roadmap saved', variant: 'success' });
      return generated;
    },
    [demoMode, eligibilityMap, pushToast, student, user]
  );

  const toggleRoadmapTask = useCallback(
    async (roadmapId: string, taskId: string) => {
      const updateList = (list: LearningRoadmap[]) =>
        list.map((r) => {
          if (r.id !== roadmapId) return r;
          const nextTasks = r.tasks.map((t) => (t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t));
          const allDone = nextTasks.length > 0 && nextTasks.every((t) => t.isCompleted);
          return { ...r, tasks: nextTasks, status: allDone ? ('completed' as const) : ('active' as const) };
        });

      if (demoMode) {
        setDemoState((prev) => ({ ...prev, roadmaps: updateList(prev.roadmaps) }));
        return;
      }
      setLiveRoadmaps(updateList);
      if (supabase) {
        const target = liveRoadmaps.find((r) => r.id === roadmapId)?.tasks.find((t) => t.id === taskId);
        if (target) {
          await supabase
            .from('roadmap_tasks')
            .update({ is_completed: !target.isCompleted, completed_at: !target.isCompleted ? new Date().toISOString() : null })
            .eq('id', taskId);
        }
      }
    },
    [demoMode, liveRoadmaps]
  );

  const adjustRoadmapDailyMinutes = useCallback(
    async (roadmapId: string, newMinutes: number) => {
      const recalc = (list: LearningRoadmap[]) =>
        list.map((r) => (r.id === roadmapId ? recalculateRoadmapSchedule(r, newMinutes) : r));
      if (demoMode) {
        setDemoState((prev) => ({ ...prev, roadmaps: recalc(prev.roadmaps) }));
        pushToast({ title: `Roadmap recalculated for ${newMinutes} mins/day` });
        return;
      }
      setLiveRoadmaps(recalc);
    },
    [demoMode, pushToast]
  );

  const addScanRecord = useCallback(
    (scan: ScanRecord) => {
      if (demoMode) {
        setDemoState((prev) => ({ ...prev, scans: [scan, ...prev.scans] }));
      } else {
        setLiveScans((prev) => [scan, ...prev]);
      }
    },
    [demoMode]
  );

  const createMentorshipRequest = useCallback(
    async (req: Omit<MentorshipRequest, 'id' | 'status' | 'createdAt' | 'studentId' | 'studentName'>) => {
      const entry: MentorshipRequest = {
        ...req,
        id: generateId('mreq'),
        studentId: student.userId || 'student',
        studentName: student.fullName || 'Student',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      if (demoMode) {
        setDemoState((prev) => ({ ...prev, mentorshipRequests: [entry, ...prev.mentorshipRequests] }));
        pushToast({ title: 'Mentorship request sent', description: `To ${req.mentorName}`, variant: 'success' });
        return;
      }
      setLiveMentorshipRequests((prev) => [entry, ...prev]);
      if (supabase && user) {
        await supabase.from('mentorship_requests').insert({
          student_id: user.id,
          mentor_id: req.mentorId,
          topic: req.topic,
          message: req.message,
        });
      }
      pushToast({ title: 'Mentorship request submitted', variant: 'success' });
    },
    [demoMode, pushToast, student.fullName, student.userId, user]
  );

  const respondMentorshipRequest = useCallback(
    async (id: string, status: 'approved' | 'rejected', feedback?: string) => {
      const update = (list: MentorshipRequest[]) =>
        list.map((r) => (r.id === id ? { ...r, status, mentorFeedback: feedback ?? r.mentorFeedback } : r));
      if (demoMode) {
        setDemoState((prev) => ({ ...prev, mentorshipRequests: update(prev.mentorshipRequests) }));
        pushToast({ title: `Mentorship request ${status}`, variant: 'success' });
        return;
      }
      setLiveMentorshipRequests(update);
      if (supabase) {
        await supabase.from('mentorship_requests').update({ status, mentor_feedback: feedback }).eq('id', id);
      }
    },
    [demoMode, pushToast]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        }));
      } else {
        setLiveNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      }
    },
    [demoMode]
  );

  const submitOpportunityReport = useCallback(
    async (opp: Opportunity, reason: string, details: string, riskFlags: string[]) => {
      const report: OpportunityReport = {
        id: generateId('rep'),
        opportunityId: opp.id,
        opportunityTitle: opp.title,
        reporterName: student.fullName || 'Student',
        reason,
        details,
        riskFlags,
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      if (demoMode) {
        setDemoState((prev) => ({ ...prev, reports: [report, ...prev.reports] }));
        pushToast({ title: 'Report submitted for moderation review', variant: 'warning' });
        return;
      }
      if (supabase && user) {
        await supabase.from('opportunity_reports').insert({
          opportunity_id: opp.id,
          reporter_id: user.id,
          reason,
          details,
          risk_flags: riskFlags,
        });
      }
      setLiveReports((prev) => [report, ...prev]);
      pushToast({ title: 'Report submitted', variant: 'warning' });
    },
    [demoMode, pushToast, student.fullName, user]
  );

  const updateResume = useCallback(
    (next: ResumeData) => {
      if (demoMode) {
        setDemoState((prev) => ({ ...prev, resume: next }));
      } else {
        setLiveResume(next);
      }
    },
    [demoMode]
  );

  const publishOpportunity = useCallback(
    async (opp: Omit<Opportunity, 'id' | 'verificationStatus' | 'lastVerifiedAt'>) => {
      const created: Opportunity = {
        ...opp,
        id: generateId('opp'),
        verificationStatus: 'pending',
        lastVerifiedAt: null,
        isDemo: demoMode,
      };
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          opportunities: [created, ...prev.opportunities],
          auditLogs: [
            {
              id: generateId('audit'),
              actorLabel: 'institution@demo.pathbridge',
              action: 'opportunity_submitted_pending',
              targetTable: 'opportunities',
              targetId: created.id,
              details: `Published "${created.title}" into verification queue.`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        }));
        pushToast({ title: 'Opportunity submitted for verification', variant: 'success' });
        return;
      }
      if (supabase && user) {
        await supabase.from('opportunities').insert({
          title: opp.title,
          organization_name: opp.organizationName,
          category: opp.category,
          description: opp.description,
          eligibility_summary: opp.eligibilitySummary,
          location: opp.location,
          mode: opp.mode,
          compensation_text: opp.compensationText,
          application_fee: opp.applicationFee,
          is_free_to_apply: opp.isFreeToApply,
          deadline: opp.deadline,
          official_url: opp.officialUrl,
          contact_email: opp.contactEmail,
          application_instructions: opp.applicationInstructions,
          required_documents: opp.requiredDocuments,
          verification_status: 'pending',
          created_by: user.id,
        });
      }
      setLiveOpportunities((prev) => [created, ...prev]);
    },
    [demoMode, pushToast, user]
  );

  const adminVerifyOpportunity = useCallback(
    async (opportunityId: string, status: VerificationStatus) => {
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          opportunities: prev.opportunities.map((o) =>
            o.id === opportunityId
              ? { ...o, verificationStatus: status, lastVerifiedAt: status === 'verified' ? new Date().toISOString() : o.lastVerifiedAt }
              : o
          ),
          auditLogs: [
            {
              id: generateId('audit'),
              actorLabel: 'admin@demo.pathbridge',
              action: `opportunity_${status}`,
              targetTable: 'opportunities',
              targetId: opportunityId,
              details: `Admin marked opportunity status as "${status}".`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        }));
        pushToast({ title: `Opportunity marked ${status}`, variant: 'success' });
        return;
      }
      if (!supabase) return;
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const res = await fetch('/api/admin/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'verify_opportunity', payload: { opportunityId, status } }),
      });
      if (res.ok) {
        setLiveOpportunities((prev) =>
          prev.map((o) => (o.id === opportunityId ? { ...o, verificationStatus: status } : o))
        );
        pushToast({ title: `Opportunity ${status}`, variant: 'success' });
      } else {
        pushToast({ title: 'Admin authorization failed', variant: 'danger' });
      }
    },
    [demoMode, pushToast]
  );

  const adminVerifyMentor = useCallback(
    async (mentorId: string, status: VerificationStatus) => {
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          mentors: prev.mentors.map((m) => (m.userId === mentorId ? { ...m, verificationStatus: status } : m)),
          auditLogs: [
            {
              id: generateId('audit'),
              actorLabel: 'admin@demo.pathbridge',
              action: `mentor_${status}`,
              targetTable: 'mentor_profiles',
              targetId: mentorId,
              details: `Admin marked mentor verification as "${status}".`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        }));
        pushToast({ title: `Mentor ${status}`, variant: 'success' });
        return;
      }
      if (!supabase) return;
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      await fetch('/api/admin/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'verify_mentor', payload: { mentorId, status } }),
      });
    },
    [demoMode, pushToast]
  );

  const adminResolveReport = useCallback(
    async (reportId: string, status: 'resolved' | 'dismissed', notes: string) => {
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status, resolutionNotes: notes } : r)),
          auditLogs: [
            {
              id: generateId('audit'),
              actorLabel: 'admin@demo.pathbridge',
              action: `report_${status}`,
              targetTable: 'opportunity_reports',
              targetId: reportId,
              details: notes || `Report ${status}`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        }));
        pushToast({ title: `Report ${status}`, variant: 'success' });
        return;
      }
      if (!supabase) return;
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      await fetch('/api/admin/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'resolve_report', payload: { reportId, status, resolutionNotes: notes } }),
      });
    },
    [demoMode, pushToast]
  );

  const signOut = useCallback(async () => {
    if (demoMode) {
      exitDemoMode();
      return;
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  }, [demoMode, exitDemoMode]);

  const value: AppContextValue = {
    loading,
    isSupabaseReady: isSupabaseConfigured,
    apiHealth,
    user,
    demoMode,
    roles,
    activeRole,
    setDemoRole,
    enterDemoMode,
    exitDemoMode,
    resetDemoState,
    language,
    setLanguage,
    darkMode,
    setDarkMode,
    highContrast,
    setHighContrast,
    lowBandwidth,
    setLowBandwidth,
    student,
    updateStudentProfile,
    deleteStudentAccountData,
    opportunities,
    eligibilityMap,
    savedOpportunityIds,
    toggleSaveOpportunity,
    applications,
    createApplicationFromOpportunity,
    updateApplication,
    toggleChecklistItem,
    addChecklistItem,
    roadmaps,
    createRoadmapForOpportunity,
    toggleRoadmapTask,
    adjustRoadmapDailyMinutes,
    scans,
    addScanRecord,
    mentors,
    mentorshipRequests,
    createMentorshipRequest,
    respondMentorshipRequest,
    notifications,
    markNotificationRead,
    reports,
    submitOpportunityReport,
    auditLogs,
    resume,
    updateResume,
    publishOpportunity,
    adminVerifyOpportunity,
    adminVerifyMentor,
    adminResolveReport,
    signOut,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
