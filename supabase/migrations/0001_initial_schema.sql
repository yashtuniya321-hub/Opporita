-- ==============================================================================
-- PathBridge AI — Initial Database Schema Migration (0001)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('student', 'mentor', 'institution', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.opportunity_category AS ENUM (
    'internship',
    'scholarship',
    'hackathon',
    'competition',
    'fellowship',
    'mentorship',
    'free_course',
    'apprenticeship',
    'student_program'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.verification_status AS ENUM ('pending', 'verified', 'rejected', 'flagged');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.eligibility_classification AS ENUM (
    'eligible',
    'potentially_eligible',
    'incomplete_info',
    'ineligible'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.application_stage AS ENUM (
    'saved',
    'preparing',
    'ready_to_apply',
    'applied',
    'interview',
    'selected',
    'rejected',
    'withdrawn'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.mentorship_status AS ENUM ('pending', 'approved', 'rejected', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.report_status AS ENUM ('open', 'reviewing', 'resolved', 'dismissed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Updated-at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT,
  avatar_url TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'mr')),
  low_bandwidth_mode BOOLEAN NOT NULL DEFAULT FALSE,
  high_contrast_mode BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. User Roles (Strict RBAC — users cannot self-assign privileged roles)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'student',
  granted_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);

-- 3. Institutions
CREATE TABLE IF NOT EXISTS public.institutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  domain TEXT,
  location TEXT,
  institution_type TEXT NOT NULL DEFAULT 'university',
  contact_email TEXT,
  verified_status public.verification_status NOT NULL DEFAULT 'pending',
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Organizations
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  website_url TEXT,
  official_email_domain TEXT,
  country TEXT DEFAULT 'India',
  verified_status public.verification_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Skills Taxonomy
CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'technical',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Student Profiles
CREATE TABLE IF NOT EXISTS public.student_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  education_level TEXT NOT NULL DEFAULT 'undergraduate',
  course TEXT NOT NULL DEFAULT '',
  academic_year INTEGER CHECK (academic_year BETWEEN 1 AND 6),
  graduation_year INTEGER CHECK (graduation_year BETWEEN 2024 AND 2035),
  location_region TEXT NOT NULL DEFAULT '',
  location_state TEXT NOT NULL DEFAULT '',
  career_interests TEXT[] NOT NULL DEFAULT '{}',
  preferred_categories public.opportunity_category[] NOT NULL DEFAULT '{}',
  daily_study_minutes INTEGER NOT NULL DEFAULT 60 CHECK (daily_study_minutes BETWEEN 15 AND 480),
  learning_preference TEXT NOT NULL DEFAULT 'hands_on',
  underserved_region_consent BOOLEAN NOT NULL DEFAULT FALSE,
  scholarship_financial_tier TEXT,
  scholarship_consent_at TIMESTAMPTZ,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  resume_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Student Skills
CREATE TABLE IF NOT EXISTS public.student_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.student_profiles(user_id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  proficiency TEXT NOT NULL DEFAULT 'beginner' CHECK (proficiency IN ('beginner', 'intermediate', 'advanced')),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, skill_id)
);

-- 8. Opportunities
CREATE TABLE IF NOT EXISTS public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  organization_id UUID REFERENCES public.organizations(id),
  organization_name TEXT NOT NULL,
  institution_id UUID REFERENCES public.institutions(id),
  category public.opportunity_category NOT NULL,
  description TEXT NOT NULL,
  eligibility_summary TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT 'Remote',
  mode TEXT NOT NULL DEFAULT 'remote' CHECK (mode IN ('remote', 'onsite', 'hybrid')),
  compensation_text TEXT,
  compensation_amount NUMERIC(12, 2),
  application_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
  is_free_to_apply BOOLEAN NOT NULL DEFAULT TRUE,
  deadline TIMESTAMPTZ,
  official_url TEXT,
  contact_email TEXT,
  application_instructions TEXT,
  required_documents TEXT[] NOT NULL DEFAULT '{}',
  verification_status public.verification_status NOT NULL DEFAULT 'pending',
  verified_by UUID REFERENCES public.profiles(id),
  last_verified_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Structured Opportunity Requirements
CREATE TABLE IF NOT EXISTS public.opportunity_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  requirement_type TEXT NOT NULL CHECK (
    requirement_type IN ('skill', 'document', 'education_level', 'academic_year', 'graduation_year', 'location', 'gpa', 'age', 'other')
  ),
  requirement_key TEXT NOT NULL,
  requirement_value TEXT NOT NULL,
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  is_fixable_before_deadline BOOLEAN NOT NULL DEFAULT TRUE,
  estimated_prep_hours NUMERIC(5, 1) DEFAULT 4,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Opportunity Sources
CREATE TABLE IF NOT EXISTS public.opportunity_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL DEFAULT 'official_website',
  source_url TEXT,
  raw_excerpt TEXT,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Saved Opportunities
CREATE TABLE IF NOT EXISTS public.saved_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, opportunity_id)
);

-- 12. Eligibility Results
CREATE TABLE IF NOT EXISTS public.eligibility_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  classification public.eligibility_classification NOT NULL,
  skill_match_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
  satisfied_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  learnable_gaps JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  fixed_restrictions JSONB NOT NULL DEFAULT '[]'::jsonb,
  unknown_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation TEXT NOT NULL DEFAULT '',
  computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, opportunity_id)
);

-- 13. Applications (Private Student Tracker)
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id UUID REFERENCES public.opportunities(id) ON DELETE SET NULL,
  custom_title TEXT,
  custom_org TEXT,
  stage public.application_stage NOT NULL DEFAULT 'saved',
  deadline TIMESTAMPTZ,
  notes TEXT NOT NULL DEFAULT '',
  interview_prep_notes TEXT NOT NULL DEFAULT '',
  outcome_voluntarily_reported BOOLEAN NOT NULL DEFAULT FALSE,
  position_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Application Checklists
CREATE TABLE IF NOT EXISTS public.application_checklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  category TEXT NOT NULL DEFAULT 'general',
  due_date TIMESTAMPTZ,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Learning Roadmaps
CREATE TABLE IF NOT EXISTS public.learning_roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id UUID REFERENCES public.opportunities(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  daily_minutes INTEGER NOT NULL DEFAULT 60,
  target_deadline TIMESTAMPTZ,
  estimated_total_hours NUMERIC(6, 1) NOT NULL DEFAULT 0,
  disclaimer_acknowledged BOOLEAN NOT NULL DEFAULT TRUE,
  mini_project JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Roadmap Tasks
CREATE TABLE IF NOT EXISTS public.roadmap_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.learning_roadmaps(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL DEFAULT 1,
  week_number INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  resource_title TEXT,
  resource_url TEXT,
  task_type TEXT NOT NULL DEFAULT 'concept' CHECK (task_type IN ('concept', 'exercise', 'mini_project', 'checklist')),
  estimated_minutes INTEGER NOT NULL DEFAULT 30,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. Uploaded Documents
CREATE TABLE IF NOT EXISTS public.uploaded_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760),
  document_kind TEXT NOT NULL DEFAULT 'opportunity_poster',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. AI Scan Results
CREATE TABLE IF NOT EXISTS public.scan_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_id UUID REFERENCES public.uploaded_documents(id) ON DELETE SET NULL,
  source_url TEXT,
  raw_text_excerpt TEXT,
  extracted_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  user_corrected_payload JSONB,
  verification_questions TEXT[] NOT NULL DEFAULT '{}',
  trust_assessment JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. Mentor Profiles
CREATE TABLE IF NOT EXISTS public.mentor_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  headline TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  expertise TEXT[] NOT NULL DEFAULT '{}',
  organization_name TEXT NOT NULL DEFAULT '',
  languages TEXT[] NOT NULL DEFAULT '{en}',
  verification_status public.verification_status NOT NULL DEFAULT 'pending',
  verified_by UUID REFERENCES public.profiles(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. Mentor Availability
CREATE TABLE IF NOT EXISTS public.mentor_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(user_id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. Mentorship Requests
CREATE TABLE IF NOT EXISTS public.mentorship_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mentor_id UUID NOT NULL REFERENCES public.mentor_profiles(user_id) ON DELETE CASCADE,
  application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  availability_id UUID REFERENCES public.mentor_availability(id) ON DELETE SET NULL,
  topic TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status public.mentorship_status NOT NULL DEFAULT 'pending',
  mentor_feedback TEXT,
  scheduled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  notification_type TEXT NOT NULL DEFAULT 'system',
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. Opportunity Reports
CREATE TABLE IF NOT EXISTS public.opportunity_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  risk_flags TEXT[] NOT NULL DEFAULT '{}',
  status public.report_status NOT NULL DEFAULT 'open',
  reviewed_by UUID REFERENCES public.profiles(id),
  resolution_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. Consent Records
CREATE TABLE IF NOT EXISTS public.consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL,
  granted BOOLEAN NOT NULL,
  consent_text_version TEXT NOT NULL DEFAULT 'v1.0',
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

-- 25. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 26. Institution Student Participation (Explicit Consent)
CREATE TABLE IF NOT EXISTS public.institution_students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  consent_granted BOOLEAN NOT NULL DEFAULT FALSE,
  consented_at TIMESTAMPTZ,
  UNIQUE (institution_id, student_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_category ON public.opportunities(category);
CREATE INDEX IF NOT EXISTS idx_opportunities_verification ON public.opportunities(verification_status);
CREATE INDEX IF NOT EXISTS idx_opportunities_deadline ON public.opportunities(deadline);
CREATE INDEX IF NOT EXISTS idx_opp_reqs_opportunity_id ON public.opportunity_requirements(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_applications_student_id ON public.applications(student_id);
CREATE INDEX IF NOT EXISTS idx_applications_stage ON public.applications(stage);
CREATE INDEX IF NOT EXISTS idx_roadmaps_student_id ON public.learning_roadmaps(student_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_roadmap_id ON public.roadmap_tasks(roadmap_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_mentorship_student_mentor ON public.mentorship_requests(student_id, mentor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- Attach updated_at triggers
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'institutions', 'organizations', 'student_profiles',
    'opportunities', 'applications', 'learning_roadmaps', 'scan_results',
    'mentor_profiles', 'mentorship_requests', 'opportunity_reports'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', t, t);
  END LOOP;
END $$;
