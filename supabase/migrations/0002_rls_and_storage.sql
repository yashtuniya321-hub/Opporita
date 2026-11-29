-- ==============================================================================
-- PathBridge AI — Row Level Security, RBAC Functions & Storage Policies (0002)
-- ==============================================================================

-- Security-definer role checks (never rely solely on frontend routing)
CREATE OR REPLACE FUNCTION public.has_role(uid UUID, target_role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = uid AND role = target_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(uid UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(uid, 'admin'::public.app_role);
$$;

-- New user bootstrap trigger: always creates profile + 'student' role only
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.student_profiles (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Guard: prevent non-admins from verifying mentors or opportunities via direct client update
CREATE OR REPLACE FUNCTION public.guard_verification_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
    IF NOT public.is_admin(auth.uid()) AND auth.role() <> 'service_role' THEN
      RAISE EXCEPTION 'Only administrators can change verification_status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_opportunity_verification ON public.opportunities;
CREATE TRIGGER trg_guard_opportunity_verification
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW EXECUTE FUNCTION public.guard_verification_fields();

DROP TRIGGER IF EXISTS trg_guard_mentor_verification ON public.mentor_profiles;
CREATE TRIGGER trg_guard_mentor_verification
  BEFORE UPDATE ON public.mentor_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_verification_fields();

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eligibility_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploaded_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scan_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_students ENABLE ROW LEVEL SECURITY;

-- Policies: Profiles
CREATE POLICY "Users view own profile or admins view all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin(auth.uid()));

CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Policies: User Roles
CREATE POLICY "Users read own roles or admins read all"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Only admins manage roles"
  ON public.user_roles FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Policies: Skills (Public read, Admin write)
CREATE POLICY "Anyone can view skills"
  ON public.skills FOR SELECT USING (TRUE);

CREATE POLICY "Admins manage skills"
  ON public.skills FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Policies: Student Profiles & Student Skills
CREATE POLICY "Students manage own profile"
  ON public.student_profiles FOR ALL
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Students manage own skills"
  ON public.student_skills FOR ALL
  USING (auth.uid() = student_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = student_id OR public.is_admin(auth.uid()));

-- Policies: Institutions & Organizations
CREATE POLICY "Verified institutions readable by all"
  ON public.institutions FOR SELECT
  USING (verified_status = 'verified' OR created_by = auth.uid() OR public.is_admin(auth.uid()));

CREATE POLICY "Admins manage institutions"
  ON public.institutions FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Verified organizations readable by all"
  ON public.organizations FOR SELECT
  USING (verified_status = 'verified' OR public.is_admin(auth.uid()));

CREATE POLICY "Admins manage organizations"
  ON public.organizations FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Policies: Opportunities, Requirements & Sources
CREATE POLICY "Public reads verified opportunities or creator/admin"
  ON public.opportunities FOR SELECT
  USING (verification_status = 'verified' OR created_by = auth.uid() OR public.is_admin(auth.uid()));

CREATE POLICY "Institutions and admins insert opportunities"
  ON public.opportunities FOR INSERT
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (public.has_role(auth.uid(), 'institution') AND verification_status = 'pending' AND created_by = auth.uid())
  );

CREATE POLICY "Creators update pending or admins update any opportunity"
  ON public.opportunities FOR UPDATE
  USING (public.is_admin(auth.uid()) OR (created_by = auth.uid() AND verification_status = 'pending'))
  WITH CHECK (public.is_admin(auth.uid()) OR (created_by = auth.uid() AND verification_status = 'pending'));

CREATE POLICY "Admins delete opportunities"
  ON public.opportunities FOR DELETE
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Requirements readable if parent opportunity is visible"
  ON public.opportunity_requirements FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_id
      AND (o.verification_status = 'verified' OR o.created_by = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

CREATE POLICY "Admins or creators manage requirements"
  ON public.opportunity_requirements FOR ALL
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.created_by = auth.uid())
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.created_by = auth.uid())
  );

CREATE POLICY "Sources readable if parent opportunity is visible"
  ON public.opportunity_sources FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_id
      AND (o.verification_status = 'verified' OR o.created_by = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

-- Policies: Private Student Records (Saved, Eligibility, Applications, Roadmaps, Scans, Docs, Consents, Notifications)
CREATE POLICY "Own saved opportunities"
  ON public.saved_opportunities FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Own eligibility results"
  ON public.eligibility_results FOR ALL
  USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Own applications only"
  ON public.applications FOR ALL
  USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Own application checklists"
  ON public.application_checklists FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.applications a WHERE a.id = application_id AND a.student_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.applications a WHERE a.id = application_id AND a.student_id = auth.uid())
  );

CREATE POLICY "Own roadmaps only"
  ON public.learning_roadmaps FOR ALL
  USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Own roadmap tasks"
  ON public.roadmap_tasks FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.learning_roadmaps r WHERE r.id = roadmap_id AND r.student_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.learning_roadmaps r WHERE r.id = roadmap_id AND r.student_id = auth.uid())
  );

CREATE POLICY "Own uploaded documents"
  ON public.uploaded_documents FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Own scan results"
  ON public.scan_results FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Own notifications"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Own consent records"
  ON public.consent_records FOR ALL
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id);

-- Policies: Mentorship
CREATE POLICY "Verified mentors readable by all"
  ON public.mentor_profiles FOR SELECT
  USING (verification_status = 'verified' OR user_id = auth.uid() OR public.is_admin(auth.uid()));

CREATE POLICY "Mentors manage own profile"
  ON public.mentor_profiles FOR ALL
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Mentor availability readable for verified mentors"
  ON public.mentor_availability FOR SELECT
  USING (
    auth.uid() = mentor_id
    OR EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.user_id = mentor_id AND mp.verification_status = 'verified')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Mentors manage own availability"
  ON public.mentor_availability FOR ALL
  USING (auth.uid() = mentor_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = mentor_id OR public.is_admin(auth.uid()));

CREATE POLICY "Mentorship requests visible to student or target mentor"
  ON public.mentorship_requests FOR SELECT
  USING (auth.uid() = student_id OR auth.uid() = mentor_id OR public.is_admin(auth.uid()));

CREATE POLICY "Students create mentorship requests"
  ON public.mentorship_requests FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Mentor or student updates mentorship request"
  ON public.mentorship_requests FOR UPDATE
  USING (auth.uid() = student_id OR auth.uid() = mentor_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = student_id OR auth.uid() = mentor_id OR public.is_admin(auth.uid()));

-- Policies: Opportunity Reports
CREATE POLICY "Reporters see own reports, admins see all"
  ON public.opportunity_reports FOR SELECT
  USING (auth.uid() = reporter_id OR public.is_admin(auth.uid()));

CREATE POLICY "Authenticated users report opportunities"
  ON public.opportunity_reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admins update reports"
  ON public.opportunity_reports FOR UPDATE
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Policies: Audit Logs
CREATE POLICY "Only admins view audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin(auth.uid()));

-- Policies: Institution Student Consent
CREATE POLICY "Students and consented institutions view links"
  ON public.institution_students FOR SELECT
  USING (
    auth.uid() = student_id
    OR public.is_admin(auth.uid())
    OR (
      consent_granted = TRUE
      AND EXISTS (SELECT 1 FROM public.institutions i WHERE i.id = institution_id AND i.created_by = auth.uid())
    )
  );

CREATE POLICY "Students control own institution consent"
  ON public.institution_students FOR ALL
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

-- Private Storage Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('student-documents', 'student-documents', FALSE, 10485760, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']),
  ('opportunity-posters', 'opportunity-posters', FALSE, 10485760, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users access only own folder in student-documents"
  ON storage.objects FOR ALL
  USING (bucket_id = 'student-documents' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'student-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users access only own folder in opportunity-posters"
  ON storage.objects FOR ALL
  USING (bucket_id = 'opportunity-posters' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'opportunity-posters' AND auth.uid()::text = (storage.foldername(name))[1]);
