-- =============================================================================
-- Codeeye System (Greenhope University) — Production Supabase PostgreSQL Schema
-- Safe to run once or re-run anytime inside the Supabase SQL Editor.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('student', 'admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.election_status AS ENUM ('draft', 'active', 'paused', 'closed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2. TABLES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  student_id TEXT UNIQUE NOT NULL,
  department TEXT NOT NULL DEFAULT 'Computer Science',
  role public.user_role NOT NULL DEFAULT 'student',
  has_voted BOOLEAN NOT NULL DEFAULT FALSE,
  voted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  max_votes INT NOT NULL DEFAULT 1 CHECK (max_votes >= 1),
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  faculty TEXT NOT NULL,
  position_id UUID NOT NULL REFERENCES public.positions(id) ON DELETE CASCADE,
  manifesto TEXT NOT NULL,
  photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PRIVACY GUARANTEE: Notice there is intentionally NO user_id or student_id column!
CREATE TABLE IF NOT EXISTS public.votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  position_id UUID NOT NULL REFERENCES public.positions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.election_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  title TEXT NOT NULL DEFAULT '2026 Student Union General Election',
  description TEXT NOT NULL DEFAULT 'Annual democratic election for the Greenhope University Student Council.',
  status public.election_status NOT NULL DEFAULT 'active',
  deadline TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '5 days'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.election_settings (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- 3. HELPER FUNCTION FOR STRICT RBAC
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- 4. ROW LEVEL SECURITY (RLS) ON EVERY TABLE
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.election_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "Users read own profile or admin reads all" ON public.profiles;
CREATE POLICY "Users read own profile or admin reads all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Admins insert profiles" ON public.profiles;
CREATE POLICY "Admins insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update profiles" ON public.profiles;
CREATE POLICY "Admins update profiles"
  ON public.profiles FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins delete non-self profiles" ON public.profiles;
CREATE POLICY "Admins delete non-self profiles"
  ON public.profiles FOR DELETE
  USING (public.is_admin() AND auth.uid() <> id);

-- Positions policies
DROP POLICY IF EXISTS "Authenticated users view positions" ON public.positions;
CREATE POLICY "Authenticated users view positions"
  ON public.positions FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins manage positions" ON public.positions;
CREATE POLICY "Admins manage positions"
  ON public.positions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Candidates policies
DROP POLICY IF EXISTS "Authenticated users view candidates" ON public.candidates;
CREATE POLICY "Authenticated users view candidates"
  ON public.candidates FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins manage candidates" ON public.candidates;
CREATE POLICY "Admins manage candidates"
  ON public.candidates FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Votes policies: NO direct client inserts! Only atomic RPC can insert.
DROP POLICY IF EXISTS "Only admins view anonymous votes" ON public.votes;
CREATE POLICY "Only admins view anonymous votes"
  ON public.votes FOR SELECT
  USING (public.is_admin());

-- Election settings policies
DROP POLICY IF EXISTS "Authenticated users read election settings" ON public.election_settings;
CREATE POLICY "Authenticated users read election settings"
  ON public.election_settings FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins update election settings" ON public.election_settings;
CREATE POLICY "Admins update election settings"
  ON public.election_settings FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Audit logs policies: Immutable — admins read and append only.
DROP POLICY IF EXISTS "Only admins read audit logs" ON public.audit_logs;
CREATE POLICY "Only admins read audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Only admins insert audit logs" ON public.audit_logs;
CREATE POLICY "Only admins insert audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (public.is_admin());

-- 5. ATOMIC SINGLE-POSITION VOTE RPC
CREATE OR REPLACE FUNCTION public.cast_vote(p_candidate_id UUID, p_position_id UUID)
RETURNS VOID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_voted BOOLEAN;
  v_role public.user_role;
  v_status public.election_status;
  v_valid_pair BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT status INTO v_status FROM public.election_settings WHERE id = 1;
  IF v_status <> 'active' THEN
    RAISE EXCEPTION 'Voting is currently closed or paused.';
  END IF;

  SELECT has_voted, role INTO v_has_voted, v_role
  FROM public.profiles
  WHERE id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Voter profile not found.';
  END IF;

  IF v_role <> 'student' THEN
    RAISE EXCEPTION 'Only registered students may cast ballots.';
  END IF;

  IF v_has_voted THEN
    RAISE EXCEPTION 'You have already voted.';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.candidates
    WHERE id = p_candidate_id AND position_id = p_position_id
  ) INTO v_valid_pair;

  IF NOT v_valid_pair THEN
    RAISE EXCEPTION 'Invalid candidate for selected position.';
  END IF;

  INSERT INTO public.votes (candidate_id, position_id)
  VALUES (p_candidate_id, p_position_id);

  UPDATE public.profiles
  SET has_voted = TRUE, voted_at = NOW()
  WHERE id = auth.uid();
END;
$$;

-- 6. ATOMIC MULTI-POSITION BALLOT RPC (Prevents duplicate position stuffing)
CREATE OR REPLACE FUNCTION public.cast_ballot(p_selections JSONB)
RETURNS JSONB
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_voted BOOLEAN;
  v_role public.user_role;
  v_status public.election_status;
  v_item JSONB;
  v_candidate_id UUID;
  v_position_id UUID;
  v_valid_pair BOOLEAN;
  v_position_count INT;
  v_selection_count INT;
  v_distinct_positions INT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF jsonb_typeof(p_selections) <> 'array' THEN
    RAISE EXCEPTION 'Invalid ballot payload.';
  END IF;

  SELECT status INTO v_status FROM public.election_settings WHERE id = 1;
  IF v_status <> 'active' THEN
    RAISE EXCEPTION 'Voting is currently closed or paused.';
  END IF;

  SELECT has_voted, role INTO v_has_voted, v_role
  FROM public.profiles
  WHERE id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Voter profile not found.';
  END IF;

  IF v_role <> 'student' THEN
    RAISE EXCEPTION 'Only registered students may cast ballots.';
  END IF;

  IF v_has_voted THEN
    RAISE EXCEPTION 'You have already voted.';
  END IF;

  SELECT COUNT(*) INTO v_position_count FROM public.positions;
  v_selection_count := jsonb_array_length(p_selections);

  SELECT COUNT(DISTINCT (item->>'position_id')::UUID)
  INTO v_distinct_positions
  FROM jsonb_array_elements(p_selections) AS item;

  IF v_selection_count = 0 OR v_selection_count <> v_position_count OR v_distinct_positions <> v_position_count THEN
    RAISE EXCEPTION 'Please select exactly one candidate for every position.';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_selections)
  LOOP
    v_candidate_id := (v_item->>'candidate_id')::UUID;
    v_position_id := (v_item->>'position_id')::UUID;

    SELECT EXISTS (
      SELECT 1 FROM public.candidates
      WHERE id = v_candidate_id AND position_id = v_position_id
    ) INTO v_valid_pair;

    IF NOT v_valid_pair THEN
      RAISE EXCEPTION 'Invalid candidate selection detected.';
    END IF;

    INSERT INTO public.votes (candidate_id, position_id)
    VALUES (v_candidate_id, v_position_id);
  END LOOP;

  UPDATE public.profiles
  SET has_voted = TRUE, voted_at = NOW()
  WHERE id = auth.uid();

  RETURN jsonb_build_object(
    'receipt_code', 'GH-' || upper(substring(gen_random_uuid()::TEXT, 1, 8)),
    'submitted_at', NOW()
  );
END;
$$;

-- 7. ADMIN EMERGENCY RESET VOTE STATUS (Logged in audit_logs)
CREATE OR REPLACE FUNCTION public.admin_reset_student_vote(p_student_profile_id UUID)
RETURNS VOID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_name TEXT;
  v_student_name TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  SELECT full_name INTO v_admin_name FROM public.profiles WHERE id = auth.uid();
  SELECT full_name INTO v_student_name FROM public.profiles WHERE id = p_student_profile_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Student profile not found.';
  END IF;

  UPDATE public.profiles
  SET has_voted = FALSE, voted_at = NULL
  WHERE id = p_student_profile_id;

  INSERT INTO public.audit_logs (actor_id, actor_name, action, details)
  VALUES (
    auth.uid(),
    COALESCE(v_admin_name, 'Admin'),
    'RESET_VOTE_STATUS',
    jsonb_build_object('student_id', p_student_profile_id, 'student_name', v_student_name)
  );
END;
$$;

-- 8. STORAGE BUCKET FOR CANDIDATE PHOTOS
INSERT INTO storage.buckets (id, name, public)
VALUES ('candidate-photos', 'candidate-photos', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read candidate photos" ON storage.objects;
CREATE POLICY "Public read candidate photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'candidate-photos');

DROP POLICY IF EXISTS "Admins upload candidate photos" ON storage.objects;
CREATE POLICY "Admins upload candidate photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'candidate-photos' AND public.is_admin());

DROP POLICY IF EXISTS "Admins update candidate photos" ON storage.objects;
CREATE POLICY "Admins update candidate photos"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'candidate-photos' AND public.is_admin());

DROP POLICY IF EXISTS "Admins delete candidate photos" ON storage.objects;
CREATE POLICY "Admins delete candidate photos"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'candidate-photos' AND public.is_admin());

-- 9. SEED POSITIONS (Idempotent)
INSERT INTO public.positions (title, description, max_votes, display_order) VALUES
  ('President', 'Leads the Student Union executive committee and represents Greenhope students to university governance.', 1, 1),
  ('Vice President', 'Coordinates academic affairs, inter-faculty committees, library hours, and student welfare initiatives.', 1, 2),
  ('Secretary General', 'Maintains official records, Council minutes, election transparency briefs, and student communications.', 1, 3)
ON CONFLICT (title) DO NOTHING;

-- 10. SEED DEFAULT CANDIDATES (Idempotent — matches bundled portraits in dist/src/assets/images/)
INSERT INTO public.candidates (full_name, faculty, position_id, manifesto, photo_url)
SELECT
  c.full_name,
  c.faculty,
  p.id,
  c.manifesto,
  c.photo_url
FROM (
  VALUES
    (
      'Cabdiraxmaan Cali Nuur',
      'Computer Science & IT',
      'President',
      'I will expand 24-hour digital library access across every faculty, launch a transparent semester budget ledger published openly to all students, and create paid campus research fellowships pairing undergraduates with faculty mentors.',
      '/src/assets/images/candidate_president_one_1798543036406.jpg'
    ),
    (
      'Hodan Cabdi Xasan',
      'Medicine & Health Sciences',
      'President',
      'My priority is reliable campus wellness clinics, equitable scholarship advising for incoming first-year students, and upgraded commuter shuttle schedules connecting all residence halls with main lecture blocks.',
      '/src/assets/images/candidate_president_two_1798543036770.jpg'
    ),
    (
      'Yuusuf Maxamed Cilmi',
      'Civil Engineering',
      'Vice President',
      'Working alongside each faculty representative, I will establish modern collaborative study lounges, streamline lab equipment booking online, and hold monthly open town halls with academic deans.',
      '/src/assets/images/candidate_vp_one_1798543037829.jpg'
    ),
    (
      'Fartuun Axmed Warsame',
      'Business Administration',
      'Vice President',
      'I champion stronger career placement partnerships with East African employers, annual entrepreneurship pitch grants for student-led startups, and structured peer tutoring across core quantitative courses.',
      '/src/assets/images/candidate_vp_two_1798543037331.jpg'
    ),
    (
      'Ismaaciil Xuseen Faarax',
      'Law & Governance',
      'Secretary General',
      'Clear documentation builds trust. I commit to publishing verified Student Union minutes within 48 hours of every session, maintaining an accessible digital archive of policies, and issuing weekly campus event digests.',
      '/src/assets/images/candidate_secretary_one_1798543038854.jpg'
    ),
    (
      'Aamina Siciid Maxamuud',
      'Economics & Statistics',
      'Secretary General',
      'I will introduce streamlined digital forms for student club registrations, quarterly anonymous campus feedback surveys, and bilingual English/Somali summaries for all university-wide announcements.',
      NULL
    )
) AS c(full_name, faculty, position_title, manifesto, photo_url)
JOIN public.positions p ON p.title = c.position_title
WHERE NOT EXISTS (
  SELECT 1 FROM public.candidates existing
  WHERE existing.full_name = c.full_name AND existing.position_id = p.id
);

-- 11. SYNC THE 5 AUTHORIZED PROFILES FROM auth.users (Idempotent)
INSERT INTO public.profiles (id, username, email, full_name, student_id, department, role, has_voted)
SELECT
  u.id,
  v.username,
  v.email,
  v.full_name,
  v.student_id,
  v.department,
  v.role::public.user_role,
  FALSE
FROM (
  VALUES
    ('sacdia.farax',     'sacdia.farax@greenhope.edu',     'Sacdia farax jimcalle',   'ADM-2026-001', 'Office of Electoral Governance', 'admin'),
    ('mahamed.dalmar',   'mahamed.dalmar@greenhope.edu',   'Mahamed dalmar omar',     'GH-2026-014',  'Computer Science & IT',          'student'),
    ('sahra.omar',       'sahra.omar@greenhope.edu',       'Sahra omar ahmed',        'GH-2026-028',  'Business Administration',        'student'),
    ('sayidali.mahamed', 'sayidali.mahamed@greenhope.edu', 'Sayidali mahamed abukar', 'GH-2026-041',  'Medicine & Health Sciences',     'student'),
    ('dhaqane.ahmed',    'dhaqane.ahmed@greenhope.edu',    'Dhaqane ahmed husein',    'GH-2026-053',  'Civil Engineering',              'student')
) AS v(username, email, full_name, student_id, department, role)
JOIN auth.users u ON lower(u.email) = lower(v.email)
ON CONFLICT (id) DO NOTHING;
