-- ==============================================================================
-- PathBridge AI — Initial Skills Taxonomy & Anonymized Impact View (0003)
-- ==============================================================================

INSERT INTO public.skills (slug, name, category) VALUES
  ('html', 'HTML', 'frontend'),
  ('css', 'CSS', 'frontend'),
  ('javascript', 'JavaScript', 'programming'),
  ('typescript', 'TypeScript', 'programming'),
  ('react', 'React', 'frontend'),
  ('github', 'Git & GitHub', 'tooling'),
  ('python', 'Python', 'programming'),
  ('sql', 'SQL', 'data'),
  ('tailwind-css', 'Tailwind CSS', 'frontend'),
  ('nodejs', 'Node.js', 'backend'),
  ('data-structures', 'Data Structures & Algorithms', 'cs-core'),
  ('figma', 'Figma UI Design', 'design'),
  ('machine-learning', 'Machine Learning Basics', 'ai'),
  ('technical-writing', 'Technical Writing & Documentation', 'communication'),
  ('public-speaking', 'Pitching & Presentation', 'communication'),
  ('research-methodology', 'Research Methodology', 'academic')
ON CONFLICT (slug) DO NOTHING;

-- Anonymized institutional outcome analytics view (no PII exposed)
CREATE OR REPLACE VIEW public.anonymized_impact_summary AS
SELECT
  COALESCE(sp.location_state, 'Unspecified') AS region_state,
  COUNT(DISTINCT sp.user_id) FILTER (WHERE sp.underserved_region_consent = TRUE) AS consented_students,
  COUNT(DISTINCT a.id) FILTER (WHERE a.stage IN ('applied', 'interview', 'selected')) AS applications_submitted,
  COUNT(DISTINCT a.id) FILTER (WHERE a.stage = 'interview' AND a.outcome_voluntarily_reported = TRUE) AS interviews_reported,
  COUNT(DISTINCT a.id) FILTER (WHERE a.stage = 'selected' AND a.outcome_voluntarily_reported = TRUE) AS selections_reported,
  COUNT(DISTINCT lr.id) FILTER (WHERE lr.status = 'completed') AS roadmaps_completed
FROM public.student_profiles sp
LEFT JOIN public.applications a ON a.student_id = sp.user_id
LEFT JOIN public.learning_roadmaps lr ON lr.student_id = sp.user_id
GROUP BY COALESCE(sp.location_state, 'Unspecified');
