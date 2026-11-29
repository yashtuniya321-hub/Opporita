import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { REAL_OPPORTUNITIES } from '@/data/realOpportunities';
import {
  analyzeOpportunityEligibility,
  generatePreparationRoadmap,
  recalculateRoadmapSchedule,
} from '@/lib/engines/reverseOpportunityEngine';
import { generateId } from '@/lib/utils';
import {
  getStoredAuthUser,
  isGuestSessionActive,
  loginLocalAccount,
  logoutLocalAccount,
  registerLocalAccount,
  type LocalAuthUser,
} from '@/lib/localAuth';
import type {
  AppRole,
  ApplicationChecklistItem,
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

export const DEFAULT_LOCAL_STUDENT: StudentProfile = {
  userId: 'local-student-01',
  fullName: '',
  email: '',
  educationLevel: 'undergraduate',
  course: '',
  academicYear: 1,
  graduationYear: new Date().getFullYear() + 3,
  locationRegion: '',
  locationState: '',
  skills: [],
  documentsOwned: [],
  careerInterests: [],
  preferredCategories: ['internship', 'scholarship', 'hackathon'],
  preferredLanguage: 'en',
  dailyStudyMinutes: 60,
  learningPreference: 'hands_on',
  underservedRegionConsent: false,
  scholarshipFinancialTier: 'standard',
  scholarshipConsentGiven: false,
  aiProfileConsentGiven: false,
  onboardingCompleted: false,
  gpa: null,
};

export const DEFAULT_RESUME_DATA: ResumeData = {
  template: 'modern',
  fullName: '',
  email: '',
  phone: '',
  location: '',
  links: '',
  summary: '',
  education: [],
  skills: [],
  projects: [],
  experience: [],
  certifications: [],
  achievements: [],
};

const INITIAL_NOTIFICATION: NotificationItem = {
  id: 'notif-welcome',
  title: 'Welcome to Opportia',
  body: 'Browse verified scholarships, internships, and hackathons with instant eligibility analysis.',
  type: 'system',
  isRead: false,
  createdAt: new Date().toISOString(),
  linkUrl: '/opportunities',
};

interface LocalPersistedState {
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

const STORAGE_KEY = 'opportia_frontend_state_v1';

function buildInitialLocalState(): LocalPersistedState {
  return {
    student: DEFAULT_LOCAL_STUDENT,
    opportunities: REAL_OPPORTUNITIES,
    savedOpportunityIds: ['opp-real-gsoc', 'opp-real-reliance-scholarship'],
    applications: [],
    roadmaps: [],
    scans: [],
    mentors: [],
    mentorshipRequests: [],
    notifications: [INITIAL_NOTIFICATION],
    reports: [],
    auditLogs: [],
    resume: DEFAULT_RESUME_DATA,
  };
}

function loadLocalState(): LocalPersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialLocalState();
    const parsed = JSON.parse(raw) as LocalPersistedState;
    if (!parsed.student || !Array.isArray(parsed.opportunities) || parsed.opportunities.length === 0) {
      return buildInitialLocalState();
    }
    return parsed;
  } catch {
    return buildInitialLocalState();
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

  // Admin compatibility helpers
  publishOpportunity: (opp: Omit<Opportunity, 'id' | 'verificationStatus' | 'lastVerifiedAt'>) => Promise<void>;
  adminVerifyOpportunity: (opportunityId: string, status: VerificationStatus) => Promise<void>;
  adminVerifyMentor: (mentorId: string, status: VerificationStatus) => Promise<void>;
  adminResolveReport: (reportId: string, status: 'resolved' | 'dismissed', notes: string) => Promise<void>;

  // Auth / session actions
  authUser: LocalAuthUser | null;
  isGuestSession: boolean;
  loginAccount: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpAccount: (fullName: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<LocalPersistedState>(loadLocalState);
  const [authUser, setAuthUser] = useState<LocalAuthUser | null>(getStoredAuthUser);

  // UI / Theme preferences
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    return (localStorage.getItem('opportia_pref_lang') as SupportedLanguage) || 'en';
  });
  const [darkMode, setDarkModeState] = useState<boolean>(() => {
    const saved = localStorage.getItem('opportia_pref_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [highContrast, setHighContrastState] = useState<boolean>(() => {
    return localStorage.getItem('opportia_pref_contrast') === 'true';
  });
  const [lowBandwidth, setLowBandwidthState] = useState<boolean>(() => {
    return localStorage.getItem('opportia_pref_bandwidth') === 'true';
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Apply dark mode class to html element
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('opportia_pref_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Apply high contrast class
  useEffect(() => {
    const root = document.documentElement;
    if (highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
    localStorage.setItem('opportia_pref_contrast', String(highContrast));
  }, [highContrast]);

  // Save persisted state whenever changed
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch (e) {
      console.warn('Failed to save state to localStorage', e);
    }
  }, [persisted]);

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    localStorage.setItem('opportia_pref_lang', lang);
  };

  const setDarkMode = (v: boolean) => setDarkModeState(v);
  const setHighContrast = (v: boolean) => setHighContrastState(v);
  const setLowBandwidth = (v: boolean) => {
    setLowBandwidthState(v);
    localStorage.setItem('opportia_pref_bandwidth', String(v));
  };

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Compute deterministic eligibility map for all opportunities against current student profile
  const eligibilityMap = useMemo(() => {
    const map: Record<string, EligibilityAnalysis> = {};
    for (const opp of persisted.opportunities) {
      map[opp.id] = analyzeOpportunityEligibility(persisted.student, opp);
    }
    return map;
  }, [persisted.opportunities, persisted.student]);

  // Student Profile Updates
  const updateStudentProfile = useCallback(
    async (patch: Partial<StudentProfile>) => {
      setPersisted((prev) => ({
        ...prev,
        student: { ...prev.student, ...patch },
      }));
      pushToast({ title: 'Profile updated', description: 'Your changes have been saved locally.', variant: 'success' });
    },
    [pushToast]
  );

  const deleteStudentAccountData = useCallback(async () => {
    setPersisted(buildInitialLocalState());
    pushToast({ title: 'Local data reset', description: 'All stored profile and tracking records have been cleared.', variant: 'default' });
  }, [pushToast]);

  // Save / Bookmark Opportunity
  const toggleSaveOpportunity = useCallback(
    async (opportunityId: string) => {
      setPersisted((prev) => {
        const isSaved = prev.savedOpportunityIds.includes(opportunityId);
        const nextIds = isSaved
          ? prev.savedOpportunityIds.filter((id) => id !== opportunityId)
          : [...prev.savedOpportunityIds, opportunityId];
        return { ...prev, savedOpportunityIds: nextIds };
      });
    },
    []
  );

  // Application Tracking
  const createApplicationFromOpportunity = useCallback(
    async (opp: Opportunity, stage: ApplicationStage = 'preparing'): Promise<ApplicationRecord> => {
      const existing = persisted.applications.find((a) => a.opportunityId === opp.id);
      if (existing) {
        pushToast({ title: 'Already tracking', description: `This is already in your application tracker.` });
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
        checklist: opp.requiredDocuments.map((doc, idx) => ({
          id: `check-${idx}`,
          title: doc,
          isCompleted: false,
          category: 'document',
        })),
        outcomeVoluntarilyReported: false,
        updatedAt: new Date().toISOString(),
      };

      setPersisted((prev) => ({
        ...prev,
        applications: [newApp, ...prev.applications],
      }));

      pushToast({
        title: 'Added to Applications',
        description: `Now tracking "${opp.title}".`,
        variant: 'success',
      });

      return newApp;
    },
    [persisted.applications, pushToast]
  );

  const updateApplication = useCallback(
    async (id: string, patch: Partial<ApplicationRecord>) => {
      setPersisted((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a
        ),
      }));
    },
    []
  );

  const toggleChecklistItem = useCallback(
    async (applicationId: string, itemId: string) => {
      setPersisted((prev) => ({
        ...prev,
        applications: prev.applications.map((app) => {
          if (app.id !== applicationId) return app;
          return {
            ...app,
            checklist: app.checklist.map((item) =>
              item.id === itemId ? { ...item, isCompleted: !item.isCompleted } : item
            ),
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
    },
    []
  );

  const addChecklistItem = useCallback(
    async (applicationId: string, title: string) => {
      if (!title.trim()) return;
      setPersisted((prev) => ({
        ...prev,
        applications: prev.applications.map((app) => {
          if (app.id !== applicationId) return app;
          const newItem: ApplicationChecklistItem = {
            id: generateId('check'),
            title: title.trim(),
            isCompleted: false,
            category: 'custom',
          };
          return {
            ...app,
            checklist: [...app.checklist, newItem],
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
    },
    []
  );

  // Preparation Roadmaps
  const createRoadmapForOpportunity = useCallback(
    async (opp: Opportunity, dailyMinutes?: number): Promise<LearningRoadmap | null> => {
      const minutes = dailyMinutes ?? persisted.student.dailyStudyMinutes ?? 60;
      const analysis = eligibilityMap[opp.id] || analyzeOpportunityEligibility(persisted.student, opp);
      const newRoadmap = generatePreparationRoadmap(persisted.student, opp, analysis, minutes);

      setPersisted((prev) => {
        const filtered = prev.roadmaps.filter((r) => r.opportunityId !== opp.id);
        return {
          ...prev,
          roadmaps: [newRoadmap, ...filtered],
        };
      });

      pushToast({
        title: 'Roadmap generated',
        description: `Created preparation plan for "${opp.title}".`,
        variant: 'success',
      });

      return newRoadmap;
    },
    [eligibilityMap, persisted.student, pushToast]
  );

  const toggleRoadmapTask = useCallback(
    async (roadmapId: string, taskId: string) => {
      setPersisted((prev) => ({
        ...prev,
        roadmaps: prev.roadmaps.map((rm) => {
          if (rm.id !== roadmapId) return rm;
          const nextTasks = rm.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  isCompleted: !t.isCompleted,
                  completedAt: !t.isCompleted ? new Date().toISOString() : undefined,
                }
              : t
          );
          return recalculateRoadmapSchedule({ ...rm, tasks: nextTasks }, rm.dailyMinutes);
        }),
      }));
    },
    []
  );

  const adjustRoadmapDailyMinutes = useCallback(
    async (roadmapId: string, newMinutes: number) => {
      setPersisted((prev) => ({
        ...prev,
        roadmaps: prev.roadmaps.map((rm) => {
          if (rm.id !== roadmapId) return rm;
          return recalculateRoadmapSchedule(rm, newMinutes);
        }),
      }));
    },
    []
  );

  // Scans
  const addScanRecord = useCallback((scan: ScanRecord) => {
    setPersisted((prev) => ({
      ...prev,
      scans: [scan, ...prev.scans],
    }));
  }, []);

  // Mentorship
  const createMentorshipRequest = useCallback(
    async (req: Omit<MentorshipRequest, 'id' | 'status' | 'createdAt' | 'studentId' | 'studentName'>) => {
      const newReq: MentorshipRequest = {
        ...req,
        id: generateId('mentor-req'),
        studentId: persisted.student.userId,
        studentName: persisted.student.fullName || 'Student',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setPersisted((prev) => ({
        ...prev,
        mentorshipRequests: [newReq, ...prev.mentorshipRequests],
      }));
      pushToast({ title: 'Request submitted', description: 'Mentorship request logged locally.', variant: 'success' });
    },
    [persisted.student.fullName, persisted.student.userId, pushToast]
  );

  const respondMentorshipRequest = useCallback(
    async (id: string, status: 'approved' | 'rejected', feedback?: string) => {
      setPersisted((prev) => ({
        ...prev,
        mentorshipRequests: prev.mentorshipRequests.map((r) =>
          r.id === id ? { ...r, status, feedback } : r
        ),
      }));
    },
    []
  );

  // Notifications
  const markNotificationRead = useCallback((id: string) => {
    setPersisted((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  }, []);

  // Reports
  const submitOpportunityReport = useCallback(
    async (opp: Opportunity, reason: string, details: string, riskFlags: string[]) => {
      const rep: OpportunityReport = {
        id: generateId('rep'),
        opportunityId: opp.id,
        opportunityTitle: opp.title,
        reporterName: persisted.student.fullName || 'Student',
        reason,
        details,
        riskFlags,
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      setPersisted((prev) => ({
        ...prev,
        reports: [rep, ...prev.reports],
      }));
      pushToast({ title: 'Report submitted', description: 'Thank you for keeping Opportia safe.', variant: 'default' });
    },
    [persisted.student.userId, pushToast]
  );

  // Resume
  const updateResume = useCallback((next: ResumeData) => {
    setPersisted((prev) => ({ ...prev, resume: next }));
  }, []);

  // Admin compatibility helpers
  const publishOpportunity = useCallback(
    async (opp: Omit<Opportunity, 'id' | 'verificationStatus' | 'lastVerifiedAt'>) => {
      const newOpp: Opportunity = {
        ...opp,
        id: generateId('opp-custom'),
        verificationStatus: 'verified',
        lastVerifiedAt: new Date().toISOString(),
      };
      setPersisted((prev) => ({
        ...prev,
        opportunities: [newOpp, ...prev.opportunities],
      }));
      pushToast({ title: 'Opportunity added', description: `"${opp.title}" is now available.`, variant: 'success' });
    },
    [pushToast]
  );

  const adminVerifyOpportunity = useCallback(
    async (opportunityId: string, status: VerificationStatus) => {
      setPersisted((prev) => ({
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === opportunityId ? { ...o, verificationStatus: status, lastVerifiedAt: new Date().toISOString() } : o
        ),
      }));
    },
    []
  );

  const adminVerifyMentor = useCallback(
    async (mentorId: string, status: VerificationStatus) => {
      setPersisted((prev) => ({
        ...prev,
        mentors: prev.mentors.map((m) => (m.userId === mentorId ? { ...m, verificationStatus: status } : m)),
      }));
    },
    []
  );

  const adminResolveReport = useCallback(
    async (reportId: string, status: 'resolved' | 'dismissed') => {
      setPersisted((prev) => ({
        ...prev,
        reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
      }));
    },
    []
  );

  const loginAccount = useCallback(
    async (email: string, password: string) => {
      const res = await loginLocalAccount(email, password);
      if (res.error || !res.user) {
        return { ok: false, error: res.error || 'Unable to log in.' };
      }
      setAuthUser(res.user);
      setPersisted((prev) => {
        const isDifferentUser = prev.student.userId !== res.user!.id;
        return {
          ...prev,
          student: {
            ...prev.student,
            userId: res.user!.id,
            fullName: isDifferentUser ? res.user!.fullName : prev.student.fullName || res.user!.fullName,
            email: res.user!.email,
          },
          resume: {
            ...prev.resume,
            fullName: isDifferentUser ? res.user!.fullName : prev.resume.fullName || res.user!.fullName,
            email: isDifferentUser ? res.user!.email : prev.resume.email || res.user!.email,
          },
        };
      });
      pushToast({ title: `Welcome back, ${res.user.fullName}`, description: 'Signed in with your browser-local account.' });
      return { ok: true };
    },
    [pushToast]
  );

  const signUpAccount = useCallback(
    async (fullName: string, email: string, password: string) => {
      const res = await registerLocalAccount(fullName, email, password);
      if (res.error || !res.user) {
        return { ok: false, error: res.error || 'Unable to create account.' };
      }
      setAuthUser(res.user);
      setPersisted((prev) => ({
        ...prev,
        student: {
          ...prev.student,
          userId: res.user!.id,
          fullName: res.user!.fullName,
          email: res.user!.email,
        },
        resume: {
          ...prev.resume,
          fullName: prev.resume.fullName || res.user!.fullName,
          email: prev.resume.email || res.user!.email,
        },
      }));
      pushToast({ title: 'Account created', description: `Welcome to Opportia, ${res.user.fullName}!` });
      return { ok: true };
    },
    [pushToast]
  );

  const signOut = useCallback(async () => {
    logoutLocalAccount();
    setAuthUser(null);
    pushToast({ title: 'Logged out', description: 'Your local preferences and bookmarks remain saved in this browser.' });
  }, [pushToast]);

  const resetDemoState = useCallback(() => {
    setPersisted(buildInitialLocalState());
    pushToast({ title: 'Reset complete', description: 'Data refreshed to default state.' });
  }, [pushToast]);

  const value: AppContextValue = {
    loading: false,
    isSupabaseReady: false,
    apiHealth: {
      geminiConfigured: true,
      supabaseAdminConfigured: false,
    },
    user: null,
    demoMode: false,
    roles: ['student'],
    activeRole: 'student',
    setDemoRole: () => {},
    enterDemoMode: () => {},
    exitDemoMode: () => {},
    resetDemoState,

    language,
    setLanguage,
    darkMode,
    setDarkMode,
    highContrast,
    setHighContrast,
    lowBandwidth,
    setLowBandwidth,

    student: persisted.student,
    updateStudentProfile,
    deleteStudentAccountData,
    opportunities: persisted.opportunities,
    eligibilityMap,
    savedOpportunityIds: persisted.savedOpportunityIds,
    toggleSaveOpportunity,
    applications: persisted.applications,
    createApplicationFromOpportunity,
    updateApplication,
    toggleChecklistItem,
    addChecklistItem,
    roadmaps: persisted.roadmaps,
    createRoadmapForOpportunity,
    toggleRoadmapTask,
    adjustRoadmapDailyMinutes,
    scans: persisted.scans,
    addScanRecord,
    mentors: persisted.mentors,
    mentorshipRequests: persisted.mentorshipRequests,
    createMentorshipRequest,
    respondMentorshipRequest,
    notifications: persisted.notifications,
    markNotificationRead,
    reports: persisted.reports,
    submitOpportunityReport,
    auditLogs: persisted.auditLogs,
    resume: persisted.resume,
    updateResume,

    publishOpportunity,
    adminVerifyOpportunity,
    adminVerifyMentor,
    adminResolveReport,

    authUser,
    isGuestSession: !authUser && isGuestSessionActive(),
    loginAccount,
    signUpAccount,
    signOut,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within an AppProvider');
  return ctx;
}
