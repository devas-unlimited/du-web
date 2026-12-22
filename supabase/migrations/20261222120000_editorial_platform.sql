-- Editorial fields, media, revisions, staff roles, and private playback.
-- Policies stay in Markdown. Pages, services, posts, and shop rows are edited here.

ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS body_source text,
  ADD COLUMN IF NOT EXISTS sections_source jsonb,
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS seo_description text,
  ADD COLUMN IF NOT EXISTS canonical_url text,
  ADD COLUMN IF NOT EXISTS og_image text,
  ADD COLUMN IF NOT EXISTS indexable boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS content_schema_version integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS publish_at timestamptz,
  ADD COLUMN IF NOT EXISTS unpublish_at timestamptz,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_schema_version_check;
ALTER TABLE documents ADD CONSTRAINT documents_schema_version_check CHECK (content_schema_version >= 1);

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS price_label_inr text,
  ADD COLUMN IF NOT EXISTS price_label_usd text,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE site_settings
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE navigation
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE restricted_items
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

DO $$
DECLARE constraint_name text;
BEGIN
  FOR constraint_name IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.staff_roles'::regclass AND contype = 'c'
  LOOP
    EXECUTE format('ALTER TABLE public.staff_roles DROP CONSTRAINT %I', constraint_name);
  END LOOP;
END $$;

ALTER TABLE staff_roles
  ADD CONSTRAINT staff_roles_role_check CHECK (role IN ('admin', 'editor', 'sales', 'operations', 'finance'));

CREATE TABLE IF NOT EXISTS content_schemas (
  version integer PRIMARY KEY CHECK (version >= 1),
  hero jsonb NOT NULL,
  section jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO content_schemas (version, hero, section)
VALUES (
  1,
  '{"type":"object","additionalProperties":true,"properties":{"eyebrow":{"type":"string"},"title":{"type":"string"},"subtitle":{"type":"string"},"lead":{"type":"string"},"image":{"type":"string"},"actions":{"type":"array"},"facts":{"type":"array"}}}'::jsonb,
  '{"type":"array","items":{"type":"object","additionalProperties":true}}'::jsonb
)
ON CONFLICT (version) DO NOTHING;

ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_content_schema_version_fkey;
ALTER TABLE documents
  ADD CONSTRAINT documents_content_schema_version_fkey
  FOREIGN KEY (content_schema_version) REFERENCES content_schemas(version);

CREATE TABLE IF NOT EXISTS content_state (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  version bigint NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO content_state (id, version) VALUES (1, 1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS media_assets (
  id bigserial PRIMARY KEY,
  path text NOT NULL UNIQUE,
  alt text,
  mime text,
  width integer,
  height integer,
  bytes integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS recording_playback (
  id bigserial PRIMARY KEY,
  item_id bigint NOT NULL UNIQUE REFERENCES restricted_items(id) ON DELETE CASCADE,
  video_url text,
  provider text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS entitlements (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id bigint NOT NULL REFERENCES restricted_items(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'grant',
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE (user_id, item_id)
);

CREATE TABLE IF NOT EXISTS staff_activity (
  id bigserial PRIMARY KEY,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  detail jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS documents_publish_at_idx ON documents (publish_at) WHERE status = 'draft' AND publish_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS documents_indexable_idx ON documents (status, indexable);
CREATE INDEX IF NOT EXISTS staff_activity_created_idx ON staff_activity (created_at DESC);
CREATE INDEX IF NOT EXISTS entitlements_user_idx ON entitlements (user_id);

INSERT INTO recording_playback (item_id, video_url)
SELECT id, video_url FROM restricted_items
WHERE video_url IS NOT NULL
ON CONFLICT (item_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.has_staff_role(allowed text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_roles
    WHERE user_id = auth.uid() AND role = ANY (allowed)
  );
$$;

REVOKE ALL ON FUNCTION public.has_staff_role(text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_staff_role(text[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.validate_hero(hero jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  item jsonb;
BEGIN
  IF hero IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(hero) <> 'object' THEN RETURN false; END IF;
  IF hero ? 'actions' THEN
    IF jsonb_typeof(hero->'actions') <> 'array' THEN RETURN false; END IF;
    FOR item IN SELECT value FROM jsonb_array_elements(hero->'actions') LOOP
      IF jsonb_typeof(item) <> 'object' OR jsonb_typeof(item->'label') <> 'string' OR jsonb_typeof(item->'url') <> 'string' THEN
        RETURN false;
      END IF;
    END LOOP;
  END IF;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.validate_sections(sections jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  item jsonb;
BEGIN
  IF sections IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(sections) <> 'array' THEN RETURN false; END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(sections) LOOP
    IF jsonb_typeof(item) <> 'object' THEN RETURN false; END IF;
    IF item ? 'body' AND jsonb_typeof(item->'body') NOT IN ('string', 'null') THEN RETURN false; END IF;
    IF item ? 'faq' AND jsonb_typeof(item->'faq') NOT IN ('array', 'null') THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.documents_validate_content()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NOT public.validate_hero(NEW.hero) THEN
    RAISE EXCEPTION 'hero does not match content schema %', NEW.content_schema_version;
  END IF;
  IF NOT public.validate_sections(NEW.sections) THEN
    RAISE EXCEPTION 'sections do not match content schema %', NEW.content_schema_version;
  END IF;
  IF NEW.sections_source IS NOT NULL AND NOT public.validate_sections(NEW.sections_source) THEN
    RAISE EXCEPTION 'sections_source does not match content schema %', NEW.content_schema_version;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS documents_validate_content ON documents;
CREATE TRIGGER documents_validate_content
BEFORE INSERT OR UPDATE ON documents
FOR EACH ROW EXECUTE FUNCTION public.documents_validate_content();

CREATE OR REPLACE FUNCTION public.snapshot_document()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  next_revision integer;
  payload jsonb;
  previous jsonb;
BEGIN
  payload := to_jsonb(NEW);
  IF TG_OP = 'UPDATE' THEN
    previous := to_jsonb(OLD) - 'updated_at' - 'updated_by';
    IF previous = (payload - 'updated_at' - 'updated_by') THEN
      RETURN NEW;
    END IF;
  END IF;
  SELECT coalesce(max(revision), 0) + 1 INTO next_revision
  FROM public.document_revisions WHERE document_id = NEW.id;
  INSERT INTO public.document_revisions (document_id, revision, data, created_by)
  VALUES (NEW.id, next_revision, payload, auth.uid());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS documents_snapshot ON documents;
CREATE TRIGGER documents_snapshot
AFTER INSERT OR UPDATE ON documents
FOR EACH ROW EXECUTE FUNCTION public.snapshot_document();

CREATE OR REPLACE FUNCTION public.bump_content_state()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.content_state
  SET version = version + 1, updated_at = pg_catalog.now()
  WHERE id = 1;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS documents_bump_state ON documents;
CREATE TRIGGER documents_bump_state
AFTER INSERT OR UPDATE OR DELETE ON documents
FOR EACH ROW EXECUTE FUNCTION public.bump_content_state();

DROP TRIGGER IF EXISTS products_bump_state ON products;
CREATE TRIGGER products_bump_state
AFTER INSERT OR UPDATE OR DELETE ON products
FOR EACH ROW EXECUTE FUNCTION public.bump_content_state();

CREATE OR REPLACE FUNCTION public.protect_staff_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP <> 'DELETE' AND NEW.user_id = auth.uid() THEN
    RAISE EXCEPTION 'staff cannot change their own role';
  END IF;
  IF TG_OP = 'DELETE' AND OLD.user_id = auth.uid() THEN
    RAISE EXCEPTION 'staff cannot change their own role';
  END IF;
  IF NOT public.has_staff_role(ARRAY['admin']) THEN
    RAISE EXCEPTION 'only an admin can change staff roles';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_roles_protect ON staff_roles;
CREATE TRIGGER staff_roles_protect
BEFORE INSERT OR UPDATE OR DELETE ON staff_roles
FOR EACH ROW EXECUTE FUNCTION public.protect_staff_role();

CREATE OR REPLACE FUNCTION public.publish_due_content()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  changed integer;
BEGIN
  UPDATE public.documents
  SET status = 'published', published_at = coalesce(published_at, pg_catalog.now())
  WHERE status = 'draft' AND publish_at IS NOT NULL AND publish_at <= pg_catalog.now();
  GET DIAGNOSTICS changed = ROW_COUNT;
  UPDATE public.documents
  SET status = 'archived'
  WHERE status = 'published' AND unpublish_at IS NOT NULL AND unpublish_at <= pg_catalog.now();
  RETURN changed;
END;
$$;

REVOKE ALL ON FUNCTION public.publish_due_content() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.publish_due_content() TO service_role;

CREATE OR REPLACE FUNCTION public.recording_playback_url(item_path text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.video_url
  FROM public.recording_playback p
  JOIN public.restricted_items i ON i.id = p.item_id
  JOIN public.entitlements e ON e.item_id = i.id AND e.user_id = auth.uid()
  WHERE i.path = item_path AND auth.uid() IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.recording_playback_url(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recording_playback_url(text) TO authenticated;

ALTER TABLE content_schemas ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE recording_playback ENABLE ROW LEVEL SECURITY;
ALTER TABLE entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_read_content_schemas ON content_schemas;
CREATE POLICY public_read_content_schemas ON content_schemas FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS public_read_content_state ON content_state;
CREATE POLICY public_read_content_state ON content_state FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS public_read_media ON media_assets;
CREATE POLICY public_read_media ON media_assets FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS staff_write_media ON media_assets;
CREATE POLICY staff_write_media ON media_assets FOR ALL TO authenticated
USING (public.has_staff_role(ARRAY['admin', 'editor']))
WITH CHECK (public.has_staff_role(ARRAY['admin', 'editor']));

DROP POLICY IF EXISTS playback_staff ON recording_playback;
CREATE POLICY playback_staff ON recording_playback FOR ALL TO authenticated
USING (public.has_staff_role(ARRAY['admin', 'operations']))
WITH CHECK (public.has_staff_role(ARRAY['admin', 'operations']));

DROP POLICY IF EXISTS entitlements_own ON entitlements;
CREATE POLICY entitlements_own ON entitlements FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_staff_role(ARRAY['admin', 'operations', 'finance']));

DROP POLICY IF EXISTS entitlements_staff ON entitlements;
CREATE POLICY entitlements_staff ON entitlements FOR ALL TO authenticated
USING (public.has_staff_role(ARRAY['admin', 'operations']))
WITH CHECK (public.has_staff_role(ARRAY['admin', 'operations']));

DROP POLICY IF EXISTS activity_read ON staff_activity;
CREATE POLICY activity_read ON staff_activity FOR SELECT TO authenticated
USING (actor_id = auth.uid() OR public.has_staff_role(ARRAY['admin']));

DROP POLICY IF EXISTS activity_insert ON staff_activity;
CREATE POLICY activity_insert ON staff_activity FOR INSERT TO authenticated
WITH CHECK (actor_id = auth.uid());

DROP POLICY IF EXISTS staff_insert_documents ON documents;
DROP POLICY IF EXISTS staff_update_documents ON documents;
DROP POLICY IF EXISTS staff_delete_documents ON documents;
CREATE POLICY staff_write_documents ON documents FOR ALL TO authenticated
USING (public.has_staff_role(ARRAY['admin', 'editor']))
WITH CHECK (public.has_staff_role(ARRAY['admin', 'editor']));

DROP POLICY IF EXISTS staff_read_all_documents ON documents;
CREATE POLICY staff_read_all_documents ON documents FOR SELECT TO authenticated
USING (status = 'published' OR public.has_staff_role(ARRAY['admin', 'editor']));

DROP POLICY IF EXISTS staff_insert_products ON products;
DROP POLICY IF EXISTS staff_update_products ON products;
DROP POLICY IF EXISTS staff_delete_products ON products;
CREATE POLICY sales_write_products ON products FOR ALL TO authenticated
USING (public.has_staff_role(ARRAY['admin', 'sales']))
WITH CHECK (public.has_staff_role(ARRAY['admin', 'sales']));
CREATE POLICY finance_update_products ON products FOR UPDATE TO authenticated
USING (public.has_staff_role(ARRAY['finance']))
WITH CHECK (public.has_staff_role(ARRAY['finance']));

DROP POLICY IF EXISTS staff_roles_admin_read ON staff_roles;
CREATE POLICY staff_roles_admin_read ON staff_roles FOR SELECT TO authenticated
USING (public.has_staff_role(ARRAY['admin']));

REVOKE SELECT ON restricted_items FROM authenticated;
GRANT SELECT (id, path, title, kind, sort_order, access_note, created_at, updated_at) ON restricted_items TO anon, authenticated;

GRANT SELECT ON content_schemas, content_state, media_assets TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON media_assets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON recording_playback, entitlements TO authenticated;
GRANT SELECT, INSERT ON staff_activity TO authenticated;
GRANT SELECT ON content_schemas, content_state, media_assets, recording_playback, entitlements, staff_activity TO service_role;
GRANT INSERT, UPDATE, DELETE ON content_schemas, content_state, media_assets, recording_playback, entitlements, staff_activity TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

REVOKE INSERT, UPDATE, DELETE ON media_assets, content_state, content_schemas, recording_playback, entitlements, staff_activity FROM anon;
