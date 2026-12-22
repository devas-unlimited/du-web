/*
# Events and announcements (What's New)

1. Plain-English explanation
   The Events and What's New pages were hand-maintained card lists inside page content.
   They become real records so staff can add, schedule and retire items without editing
   page layouts:
   - `events`: upcoming events, past retreats and past events with gated recordings.
     Upcoming vs past is derived from the dates, not maintained by hand.
   - `announcement_categories` + `announcements`: the What's New feed with category tabs,
     scheduled publishing (`publish_at`) and automatic expiry (`expires_at`).

2. New tables
   - announcement_categories (slug PK, label, description, sort_order)
   - announcements (title, category → announcement_categories.slug, body, image, CTA,
     status, pinned, sort_order, publish_at, expires_at, audit columns)
   - events (slug, title, category event/retreat/workshop, summary, location, mode,
     start_date/end_date, date_label, image, page_path, registration_url, video_url,
     recording_path, recording_note, status, featured, sort_order, audit columns)

3. Security
   - RLS on all three tables.
   - anon/authenticated read only published rows; announcements additionally only between
     publish_at and expires_at.
   - Writes: announcements → admin/editor; events → admin/editor/operations
     (via public.has_staff_role). anon has no write grants.
   - updated_at maintenance and content_state version bump (public cache invalidation).
*/

CREATE TABLE IF NOT EXISTS announcement_categories (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label text NOT NULL,
  description text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS announcements (
  id bigserial PRIMARY KEY,
  title text NOT NULL,
  category text REFERENCES announcement_categories(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  body text,
  image text,
  cta_label text,
  cta_url text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  pinned boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  publish_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT announcements_cta_check CHECK (cta_url IS NULL OR cta_label IS NOT NULL),
  CONSTRAINT announcements_window_check CHECK (expires_at IS NULL OR expires_at > publish_at)
);

CREATE INDEX IF NOT EXISTS announcements_feed_idx ON announcements (status, pinned DESC, publish_at DESC);
CREATE INDEX IF NOT EXISTS announcements_category_idx ON announcements (category);

CREATE TABLE IF NOT EXISTS events (
  id bigserial PRIMARY KEY,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'event' CHECK (category IN ('event', 'retreat', 'workshop')),
  summary text,
  location text,
  mode text CHECK (mode IN ('in_person', 'online', 'hybrid')),
  start_date date,
  end_date date,
  date_label text,
  image text,
  page_path text,
  registration_url text,
  video_url text,
  recording_path text,
  recording_note text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  featured boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT events_dates_check CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS events_status_start_idx ON events (status, start_date);
CREATE INDEX IF NOT EXISTS events_recording_idx ON events (status) WHERE recording_path IS NOT NULL;

ALTER TABLE announcement_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_read_announcement_categories ON announcement_categories;
CREATE POLICY public_read_announcement_categories ON announcement_categories
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS staff_write_announcement_categories ON announcement_categories;
CREATE POLICY staff_write_announcement_categories ON announcement_categories
FOR ALL TO authenticated
USING (public.has_staff_role(ARRAY['admin', 'editor']))
WITH CHECK (public.has_staff_role(ARRAY['admin', 'editor']));

DROP POLICY IF EXISTS public_read_live_announcements ON announcements;
CREATE POLICY public_read_live_announcements ON announcements
FOR SELECT TO anon, authenticated
USING (status = 'published' AND publish_at <= now() AND (expires_at IS NULL OR expires_at > now()));

DROP POLICY IF EXISTS staff_read_announcements ON announcements;
CREATE POLICY staff_read_announcements ON announcements
FOR SELECT TO authenticated
USING (public.has_staff_role(ARRAY['admin', 'editor']));

DROP POLICY IF EXISTS staff_write_announcements ON announcements;
CREATE POLICY staff_write_announcements ON announcements
FOR ALL TO authenticated
USING (public.has_staff_role(ARRAY['admin', 'editor']))
WITH CHECK (public.has_staff_role(ARRAY['admin', 'editor']));

DROP POLICY IF EXISTS public_read_published_events ON events;
CREATE POLICY public_read_published_events ON events
FOR SELECT TO anon, authenticated USING (status = 'published');

DROP POLICY IF EXISTS staff_read_events ON events;
CREATE POLICY staff_read_events ON events
FOR SELECT TO authenticated
USING (public.has_staff_role(ARRAY['admin', 'editor', 'operations']));

DROP POLICY IF EXISTS staff_write_events ON events;
CREATE POLICY staff_write_events ON events
FOR ALL TO authenticated
USING (public.has_staff_role(ARRAY['admin', 'editor', 'operations']))
WITH CHECK (public.has_staff_role(ARRAY['admin', 'editor', 'operations']));

DROP TRIGGER IF EXISTS announcement_categories_set_updated_at ON announcement_categories;
CREATE TRIGGER announcement_categories_set_updated_at BEFORE UPDATE ON announcement_categories
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS announcements_set_updated_at ON announcements;
CREATE TRIGGER announcements_set_updated_at BEFORE UPDATE ON announcements
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS events_set_updated_at ON events;
CREATE TRIGGER events_set_updated_at BEFORE UPDATE ON events
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS announcements_bump_state ON announcements;
CREATE TRIGGER announcements_bump_state AFTER INSERT OR UPDATE OR DELETE ON announcements
FOR EACH ROW EXECUTE FUNCTION public.bump_content_state();

DROP TRIGGER IF EXISTS announcement_categories_bump_state ON announcement_categories;
CREATE TRIGGER announcement_categories_bump_state AFTER INSERT OR UPDATE OR DELETE ON announcement_categories
FOR EACH ROW EXECUTE FUNCTION public.bump_content_state();

DROP TRIGGER IF EXISTS events_bump_state ON events;
CREATE TRIGGER events_bump_state AFTER INSERT OR UPDATE OR DELETE ON events
FOR EACH ROW EXECUTE FUNCTION public.bump_content_state();

GRANT SELECT ON announcement_categories, announcements, events TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON announcement_categories, announcements, events TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON announcement_categories, announcements, events FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON announcement_categories, announcements, events TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
