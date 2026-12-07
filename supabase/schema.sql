-- ============================================================================
-- MIST Nuclear Engineering Club (MNEC) — Production Supabase Schema
-- ============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. HELPER FUNCTIONS (SECURITY DEFINER to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_member_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('member', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 3. CORE TABLES
-- ============================================================================

-- 3.1 Offline-Issued Membership Registry
CREATE TABLE IF NOT EXISTS public.valid_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_number text UNIQUE NOT NULL,
  assigned_student_id text,
  assigned_name text,
  batch text,
  is_claimed boolean NOT NULL DEFAULT false,
  claimed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  claimed_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT valid_memberships_number_nonempty CHECK (length(trim(membership_number)) >= 4)
);

CREATE INDEX IF NOT EXISTS idx_valid_memberships_number
  ON public.valid_memberships (upper(trim(membership_number)));

-- 3.2 Authenticated User Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text UNIQUE NOT NULL,
  student_id text UNIQUE NOT NULL,
  batch text NOT NULL,
  membership_number text UNIQUE NOT NULL REFERENCES public.valid_memberships(membership_number),
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  avatar_url text,
  bio text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Prevent non-admin users from self-escalating role or altering membership_number
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow direct postgres / dashboard SQL Editor updates
  IF current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_admin() THEN
    NEW.role := OLD.role;
    NEW.membership_number := OLD.membership_number;
    NEW.student_id := OLD.student_id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_sensitive_columns();

-- Public-safe view for displaying article/comment authors without exposing private emails/IDs
CREATE OR REPLACE VIEW public.public_author_profiles AS
SELECT
  id,
  full_name,
  batch,
  avatar_url,
  role
FROM public.profiles;

GRANT SELECT ON public.public_author_profiles TO anon, authenticated;

-- 3.3 News & Official Club Announcements
CREATE TABLE IF NOT EXISTS public.news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  category text NOT NULL DEFAULT 'Announcement'
    CHECK (category IN ('Announcement', 'Event Notice', 'Achievement', 'Department Update', 'Recruitment')),
  summary text NOT NULL,
  content text NOT NULL,
  cover_image_url text,
  is_featured boolean NOT NULL DEFAULT false,
  published_at timestamptz NOT NULL DEFAULT now(),
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_news_published_at ON public.news (published_at DESC);

CREATE TRIGGER trg_news_updated_at
  BEFORE UPDATE ON public.news
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3.4 Member Articles & Technical Blog (Moderated Workflow)
CREATE TABLE IF NOT EXISTS public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  category text NOT NULL DEFAULT 'Nuclear Technology'
    CHECK (category IN (
      'Nuclear Technology',
      'Reactor Physics',
      'Research Summary',
      'Radiation Protection',
      'Opinion & Policy',
      'Simulation & Computing'
    )),
  tags text[] NOT NULL DEFAULT '{}',
  excerpt text NOT NULL,
  body text NOT NULL,
  cover_image_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_review_note text,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_articles_status_published ON public.articles (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_author ON public.articles (author_id, created_at DESC);

CREATE TRIGGER trg_articles_updated_at
  BEFORE UPDATE ON public.articles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Guard article moderation fields so non-admin authors cannot self-approve
CREATE OR REPLACE FUNCTION public.guard_article_moderation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_admin() THEN
    NEW.status := 'pending';
    NEW.admin_review_note := OLD.admin_review_note;
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
    NEW.published_at := NULL;
  ELSE
    IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') AND NEW.published_at IS NULL THEN
      NEW.published_at := now();
    END IF;
    IF NEW.status IN ('approved', 'rejected') AND (OLD.status IS DISTINCT FROM NEW.status) THEN
      NEW.reviewed_by := auth.uid();
      NEW.reviewed_at := now();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_article_moderation
  BEFORE UPDATE ON public.articles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_article_moderation();

-- 3.5 Article Reactions (Members Only)
CREATE TABLE IF NOT EXISTS public.article_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction_type text NOT NULL CHECK (reaction_type IN ('like', 'insightful', 'applause')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (article_id, user_id, reaction_type)
);

CREATE INDEX IF NOT EXISTS idx_article_reactions_article ON public.article_reactions (article_id);

-- 3.6 Article Comments & Nested Technical Q&A (Members Only)
CREATE TABLE IF NOT EXISTS public.article_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.article_comments(id) ON DELETE CASCADE,
  entry_type text NOT NULL DEFAULT 'comment' CHECK (entry_type IN ('comment', 'question', 'answer')),
  body text NOT NULL,
  is_resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_article_comments_article ON public.article_comments (article_id, created_at ASC);

CREATE TRIGGER trg_article_comments_updated_at
  BEFORE UPDATE ON public.article_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3.7 Executive Committee, Faculty Advisory & Past Leadership
CREATE TABLE IF NOT EXISTS public.panel_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  designation text NOT NULL,
  panel_group text NOT NULL DEFAULT 'Executive Committee'
    CHECK (panel_group IN ('Faculty Advisory', 'Executive Committee', 'Past Leadership')),
  tenure text NOT NULL,
  department_info text DEFAULT 'Department of Nuclear Science & Engineering, MIST',
  batch text,
  student_id text,
  email text,
  linkedin_url text,
  photo_url text,
  bio text,
  display_order integer NOT NULL DEFAULT 100,
  is_current boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_panel_members_order ON public.panel_members (is_current DESC, display_order ASC);

CREATE TRIGGER trg_panel_members_updated_at
  BEFORE UPDATE ON public.panel_members
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3.8 Alumni Directory
CREATE TABLE IF NOT EXISTS public.alumni (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  batch text NOT NULL,
  graduation_year integer,
  past_club_role text NOT NULL,
  current_position text NOT NULL,
  current_organization text NOT NULL,
  location text,
  research_or_industry_domain text,
  linkedin_url text,
  photo_url text,
  quote text,
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alumni_batch ON public.alumni (graduation_year DESC NULLS LAST, batch ASC);

CREATE TRIGGER trg_alumni_updated_at
  BEFORE UPDATE ON public.alumni
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3.9 Club Activities, Workshops, Competitions & Publications
CREATE TABLE IF NOT EXISTS public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  category text NOT NULL
    CHECK (category IN ('Workshop', 'Seminar', 'Competition', 'Industrial Visit', 'Webinar', 'Publication', 'Campus Event')),
  event_date date,
  year_label text NOT NULL,
  location text,
  summary text NOT NULL,
  description text NOT NULL,
  highlights text[] NOT NULL DEFAULT '{}',
  cover_image_url text,
  external_link text,
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activities_featured ON public.activities (is_featured DESC, event_date DESC NULLS LAST);

CREATE TRIGGER trg_activities_updated_at
  BEFORE UPDATE ON public.activities
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3.10 Role-Gated Resources & Courses (Split Metadata vs. Protected File Paths)
-- Public catalog table (no private storage paths or URLs stored here)
CREATE TABLE IF NOT EXISTS public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  category text NOT NULL
    CHECK (category IN ('Course Module', 'Simulation Guide', 'Lecture Notes', 'Research Paper', 'Safety & Radiation', 'Software Toolkit')),
  description text NOT NULL,
  cover_image_url text,
  file_type text NOT NULL DEFAULT 'PDF',
  file_size_label text,
  instructor_or_author text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_resources_updated_at
  BEFORE UPDATE ON public.resources
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Protected asset location table (RLS strictly blocks anonymous/non-member SELECT)
CREATE TABLE IF NOT EXISTS public.resource_assets (
  resource_id uuid PRIMARY KEY REFERENCES public.resources(id) ON DELETE CASCADE,
  storage_path text,
  external_url text,
  access_notes text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT resource_assets_has_location CHECK (
    coalesce(nullif(trim(storage_path), ''), nullif(trim(external_url), '')) IS NOT NULL
  )
);

CREATE TRIGGER trg_resource_assets_updated_at
  BEFORE UPDATE ON public.resource_assets
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3.11 Event Photo Gallery
CREATE TABLE IF NOT EXISTS public.gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  caption text,
  event_name text NOT NULL,
  event_year integer NOT NULL,
  image_url text NOT NULL,
  photographer text,
  is_featured boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_year_order ON public.gallery (event_year DESC, display_order ASC);

-- 3.12 Club & Department About Sections
CREATE TABLE IF NOT EXISTS public.about_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key text UNIQUE NOT NULL,
  title text NOT NULL,
  subtitle text,
  body text NOT NULL,
  bullet_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  display_order integer NOT NULL DEFAULT 10,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_about_sections_updated_at
  BEFORE UPDATE ON public.about_sections
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 4. SIGNUP MEMBERSHIP-VERIFICATION TRIGGER & PUBLIC VERIFY RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_membership_number text;
  v_full_name text;
  v_student_id text;
  v_batch text;
  v_membership public.valid_memberships%ROWTYPE;
BEGIN
  v_membership_number := upper(trim(coalesce(NEW.raw_user_meta_data->>'membership_number', '')));
  v_full_name := trim(coalesce(NEW.raw_user_meta_data->>'full_name', ''));
  v_student_id := trim(coalesce(NEW.raw_user_meta_data->>'student_id', ''));
  v_batch := trim(coalesce(NEW.raw_user_meta_data->>'batch', ''));

  IF v_membership_number = '' OR v_full_name = '' OR v_student_id = '' OR v_batch = '' THEN
    RAISE EXCEPTION 'Registration requires Full Name, Student ID, Batch, and an official MNEC Membership Number.';
  END IF;

  -- Lock the membership row to prevent race conditions during concurrent signups
  SELECT *
  INTO v_membership
  FROM public.valid_memberships
  WHERE upper(trim(membership_number)) = v_membership_number
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid MNEC Membership Number (%). Please obtain an official offline membership number from the MNEC Executive Committee.', v_membership_number;
  END IF;

  IF v_membership.is_claimed THEN
    RAISE EXCEPTION 'Membership Number (%) has already been claimed by an existing account.', v_membership_number;
  END IF;

  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    student_id,
    batch,
    membership_number,
    role
  )
  VALUES (
    NEW.id,
    v_full_name,
    NEW.email,
    v_student_id,
    v_batch,
    v_membership.membership_number,
    'member'
  );

  UPDATE public.valid_memberships
  SET
    is_claimed = true,
    claimed_by = NEW.id,
    claimed_at = now()
  WHERE id = v_membership.id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Safe single-ID verification helper for the Home CTA & Registration form
CREATE OR REPLACE FUNCTION public.verify_membership_number(p_membership_number text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean text := upper(trim(coalesce(p_membership_number, '')));
  v_record public.valid_memberships%ROWTYPE;
BEGIN
  IF v_clean = '' THEN
    RETURN jsonb_build_object(
      'valid', false,
      'claimed', false,
      'message', 'Enter an MNEC Membership Number (e.g., MNEC-2026-001).'
    );
  END IF;

  SELECT *
  INTO v_record
  FROM public.valid_memberships
  WHERE upper(trim(membership_number)) = v_clean;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'valid', false,
      'claimed', false,
      'message', 'Membership ID not found in the official MNEC registry.'
    );
  END IF;

  IF v_record.is_claimed THEN
    RETURN jsonb_build_object(
      'valid', true,
      'claimed', true,
      'message', 'Valid MNEC Membership ID — already activated and claimed.'
    );
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'claimed', false,
    'message', 'Verified! Unclaimed MNEC Membership ID ready for portal activation.'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_membership_number(text) TO anon, authenticated;

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.valid_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.panel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumni ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.about_sections ENABLE ROW LEVEL SECURITY;

-- 5.1 valid_memberships (Admins only)
CREATE POLICY "Admins manage valid_memberships"
  ON public.valid_memberships
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5.2 profiles
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can update any profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5.3 news
CREATE POLICY "Public can read news"
  ON public.news
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins manage news"
  ON public.news
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5.4 articles
CREATE POLICY "Public can read approved articles"
  ON public.articles
  FOR SELECT
  TO anon, authenticated
  USING (status = 'approved');

CREATE POLICY "Authors can read own articles"
  ON public.articles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = author_id);

CREATE POLICY "Admins can read all articles"
  ON public.articles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Authenticated members can submit articles"
  ON public.articles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_member_or_admin()
    AND auth.uid() = author_id
    AND status = 'pending'
  );

CREATE POLICY "Authors can edit own unapproved articles"
  ON public.articles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id AND status IN ('pending', 'rejected'))
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Admins can update any article"
  ON public.articles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Authors can delete own unapproved articles"
  ON public.articles
  FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id AND status <> 'approved');

CREATE POLICY "Admins can delete any article"
  ON public.articles
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 5.5 article_reactions
CREATE POLICY "Public can read reactions on approved articles"
  ON public.article_reactions
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id AND a.status = 'approved'
    )
    OR public.is_admin()
  );

CREATE POLICY "Authenticated members can add reactions"
  ON public.article_reactions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_member_or_admin()
    AND auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id AND a.status = 'approved'
    )
  );

CREATE POLICY "Users can remove own reactions"
  ON public.article_reactions
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- 5.6 article_comments
CREATE POLICY "Public can read comments on approved articles"
  ON public.article_comments
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id AND a.status = 'approved'
    )
    OR public.is_admin()
  );

CREATE POLICY "Authenticated members can post comments"
  ON public.article_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_member_or_admin()
    AND auth.uid() = author_id
    AND EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id AND a.status = 'approved'
    )
  );

CREATE POLICY "Authors can update own comments"
  ON public.article_comments
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id OR public.is_admin())
  WITH CHECK (auth.uid() = author_id OR public.is_admin());

CREATE POLICY "Authors or admins can delete comments"
  ON public.article_comments
  FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id OR public.is_admin());

-- 5.7 panel_members
CREATE POLICY "Public can read panel_members"
  ON public.panel_members
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins manage panel_members"
  ON public.panel_members
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5.8 alumni
CREATE POLICY "Public can read alumni"
  ON public.alumni
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins manage alumni"
  ON public.alumni
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5.9 activities
CREATE POLICY "Public can read activities"
  ON public.activities
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins manage activities"
  ON public.activities
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5.10 resources & resource_assets (Strict Role-Gated Access)
CREATE POLICY "Public can read published resource catalog"
  ON public.resources
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admins manage resources catalog"
  ON public.resources
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Non-members CANNOT query resource_assets (storage paths / URLs)
CREATE POLICY "Only authenticated members and admins can read resource_assets"
  ON public.resource_assets
  FOR SELECT
  TO authenticated
  USING (public.is_member_or_admin());

CREATE POLICY "Admins manage resource_assets"
  ON public.resource_assets
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5.11 gallery
CREATE POLICY "Public can read gallery"
  ON public.gallery
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins manage gallery"
  ON public.gallery
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5.12 about_sections
CREATE POLICY "Public can read about_sections"
  ON public.about_sections
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins manage about_sections"
  ON public.about_sections
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 6. SUPABASE STORAGE BUCKETS & STORAGE RLS POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'public-media',
    'public-media',
    true,
    10485760, -- 10 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
  ),
  (
    'member-resources',
    'member-resources',
    false,
    52428800, -- 50 MB
    ARRAY[
      'application/pdf',
      'application/zip',
      'application/x-zip-compressed',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'text/markdown',
      'text/csv'
    ]
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- public-media policies
CREATE POLICY "Public read access for public-media"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'public-media');

CREATE POLICY "Members can upload article covers to own folder in public-media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'public-media'
    AND public.is_member_or_admin()
    AND (
      public.is_admin()
      OR (
        (storage.foldername(name))[1] = 'articles'
        AND (storage.foldername(name))[2] = auth.uid()::text
      )
    )
  );

CREATE POLICY "Members can update own article covers or admins update any public-media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'public-media'
    AND (
      public.is_admin()
      OR (
        (storage.foldername(name))[1] = 'articles'
        AND (storage.foldername(name))[2] = auth.uid()::text
      )
    )
  );

CREATE POLICY "Members can delete own article covers or admins delete any public-media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'public-media'
    AND (
      public.is_admin()
      OR (
        (storage.foldername(name))[1] = 'articles'
        AND (storage.foldername(name))[2] = auth.uid()::text
      )
    )
  );

-- member-resources policies (Private bucket — authenticated members/admins only)
CREATE POLICY "Authenticated members can read member-resources"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'member-resources'
    AND public.is_member_or_admin()
  );

CREATE POLICY "Admins can upload to member-resources"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'member-resources'
    AND public.is_admin()
  );

CREATE POLICY "Admins can update member-resources"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'member-resources'
    AND public.is_admin()
  );

CREATE POLICY "Admins can delete member-resources"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'member-resources'
    AND public.is_admin()
  );
