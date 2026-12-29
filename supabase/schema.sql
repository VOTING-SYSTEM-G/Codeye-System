-- =============================================================================
-- Codeeye System (Greenhope University) — Production Supabase PostgreSQL Schema
-- Copy and execute this entire script inside the Supabase SQL Editor.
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
CREATE POLICY "Users read own profile or admin reads all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Admins insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins update profiles"
  ON public.profiles FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete non-self profiles"
  ON public.profiles FOR DELETE
  USING (public.is_admin() AND auth.uid() <> id);

-- Positions policies
CREATE POLICY "Authenticated users view positions"
  ON public.positions FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Admins manage positions"
  ON public.positions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Candidates policies
CREATE POLICY "Authenticated users view candidates"
  ON public.candidates FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Admins manage candidates"
  ON public.candidates FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Votes policies: NO direct client inserts! Only atomic RPC can insert.
-- Only admins can view anonymized aggregate rows.
CREATE POLICY "Only admins view anonymous votes"
  ON public.votes FOR SELECT
  USING (public.is_admin());

-- Election settings policies
CREATE POLICY "Authenticated users read election settings"
  ON public.election_settings FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Admins update election settings"
  ON public.election_settings FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Audit logs policies: Immutable — admins read and append via RPC/trigger only.
CREATE POLICY "Only admins read audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Only admins insert audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (public.is_admin());

-- 5. ATOMIC SINGLE-POSITION VOTE RPC (Matches PRD spec)
CREATE OR REPLACE FUNCTION public.cast_vote(p_candidate_id UUID, p_position_id UUID)
RETURNS VOID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_voted BOOLEAN;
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

  SELECT has_voted INTO v_has_voted
  FROM public.profiles
  WHERE id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Voter profile not found.';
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

  -- Insert anonymous vote with NO user reference
  INSERT INTO public.votes (candidate_id, position_id)
  VALUES (p_candidate_id, p_position_id);

  -- Lock voter status
  UPDATE public.profiles
  SET has_voted = TRUE, voted_at = NOW()
  WHERE id = auth.uid();
END;
$$;

-- 6. ATOMIC MULTI-POSITION BALLOT RPC (Recommended for full ballot submission)
CREATE OR REPLACE FUNCTION public.cast_ballot(p_selections JSONB)
RETURNS JSONB
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_voted BOOLEAN;
  v_status public.election_status;
  v_item JSONB;
  v_candidate_id UUID;
  v_position_id UUID;
  v_valid_pair BOOLEAN;
  v_position_count INT;
  v_selection_count INT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT status INTO v_status FROM public.election_settings WHERE id = 1;
  IF v_status <> 'active' THEN
    RAISE EXCEPTION 'Voting is currently closed or paused.';
  END IF;

  SELECT has_voted INTO v_has_voted
  FROM public.profiles
  WHERE id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Voter profile not found.';
  END IF;

  IF v_has_voted THEN
    RAISE EXCEPTION 'You have already voted.';
  END IF;

  SELECT COUNT(*) INTO v_position_count FROM public.positions;
  v_selection_count := jsonb_array_length(p_selections);

  IF v_selection_count = 0 OR v_selection_count <> v_position_count THEN
    RAISE EXCEPTION 'Please select one candidate for every position.';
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

  -- Return an unlinked receipt identifier (never linked to vote rows)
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

CREATE POLICY "Public read candidate photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'candidate-photos');

CREATE POLICY "Admins upload candidate photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'candidate-photos' AND public.is_admin());

CREATE POLICY "Admins update candidate photos"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'candidate-photos' AND public.is_admin());

CREATE POLICY "Admins delete candidate photos"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'candidate-photos' AND public.is_admin());

-- 9. SEED POSITIONS (Create the 5 Auth users in Supabase Dashboard -> Authentication
-- with password set securely, then insert their matching rows into public.profiles.)
INSERT INTO public.positions (title, description, max_votes, display_order) VALUES
  ('President', 'Leads the Student Union executive committee and represents Greenhope students to university governance.', 1, 1),
  ('Vice President', 'Coordinates academic affairs, inter-faculty committees, and student welfare initiatives.', 1, 2),
  ('Secretary General', 'Maintains official records, meeting minutes, election transparency, and student communications.', 1, 3)
ON CONFLICT (title) DO NOTHING;

-- Authorized User Email Mapping Reference:
--   Sacdia farax jimcalle     -> sacdia.farax@greenhope.edu     (role: admin,   id: ADM-001)
--   Mahamed dalmar omar       -> mahamed.dalmar@greenhope.edu   (role: student, id: GH-2026-014)
--   Sahra omar ahmed          -> sahra.omar@greenhope.edu       (role: student, id: GH-2026-028)
--   Sayidali mahamed abukar   -> sayidali.mahamed@greenhope.edu (role: student, id: GH-2026-041)
--   Dhaqane ahmed husein      -> dhaqane.ahmed@greenhope.edu    (role: student, id: GH-2026-053)
