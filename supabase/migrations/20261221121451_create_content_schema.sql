/*
# Content schema for database-driven site

1. Plain-English explanation
   Replaces the file-based content system (content/ YAML + Markdown) with Supabase as the
   single source of truth. One generic `documents` table stores every page, service page,
   blog post, policy page and shop page as structured JSONB (hero + sections), so no table
   per page is needed. Shop products, gated recordings, navigation, site settings,
   categories and redirects get their own tables. Revision history is stored per document.

2. New Tables
   - `site_settings`   — single-row site configuration (name, tagline, url, contact, social, footer)
   - `navigation`      — single-row header navigation tree (JSONB)
   - `categories`      — reusable taxonomy (service categories, post categories)
   - `documents`       — one row per page/post/service: path (unique), type, layout, status,
                         hero JSONB, sections JSONB, body_html (Markdown posts), seo fields
   - `document_revisions` — immutable snapshot of a document on every save (revision history)
   - `product_categories` — shop taxonomy (label + description)
   - `products`        — shop recordings with INR/USD pricing
   - `restricted_items` — gated recording/access/placeholder routes; video_url is private
   - `redirects`       — WordPress-compatible from → to mapping

3. Modified Tables
   - none (empty database)

4. Security
   - RLS enabled on every table.
   - Public (anon + authenticated) may SELECT only published content and public config.
   - Writes (INSERT/UPDATE/DELETE) allowed only for admin/editor roles via `staff_roles`.
     `staff_roles` maps auth.users.id to a role; it is populated out-of-band by an admin.
   - `restricted_items`: anon may read ONLY the public page shell columns
     (path, title, kind, sort_order) via a column-scoped grant — the private `video_url`
     column is never granted to anon. Authenticated users can read full rows (the basis
     for gated recording access).
   - `service_role` granted access for future admin-dashboard edge functions.
   - `updated_at` trigger keeps timestamps fresh.
   - Status constraint on documents/products: draft, published, archived.

5. Notes
   - JSONB shape for documents.hero matches the existing React BlockHero props exactly.
   - JSONB shape for documents.sections matches BlockSection props exactly (array, ordered).
   - Products keep price_inr/price_usd as integers (whole rupees/dollars as displayed today).
   - `documents.path` is UNIQUE and stores the exact public URL path (e.g. `/` or
     `/2026/05/22/marriage-is-a-mirror/`).
*/

-- roles of staff users who may edit content
CREATE TABLE IF NOT EXISTS staff_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'editor')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE staff_roles ENABLE ROW LEVEL SECURITY;

-- staff can see their own role row
DROP POLICY IF EXISTS "staff_read_own_role" ON staff_roles;
CREATE POLICY "staff_read_own_role"
ON staff_roles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- single-row site configuration
CREATE TABLE IF NOT EXISTS site_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name text NOT NULL,
  tagline text,
  motto text,
  description text,
  url text NOT NULL,
  logo text,
  contact jsonb NOT NULL DEFAULT '{}'::jsonb,
  social jsonb NOT NULL DEFAULT '[]'::jsonb,
  footer jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_site_settings" ON site_settings;
CREATE POLICY "public_read_site_settings"
ON site_settings FOR SELECT
TO anon, authenticated
USING (true);

-- single-row header navigation tree
CREATE TABLE IF NOT EXISTS navigation (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  cta jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE navigation ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_navigation" ON navigation;
CREATE POLICY "public_read_navigation"
ON navigation FOR SELECT
TO anon, authenticated
USING (true);

-- reusable taxonomy
CREATE TABLE IF NOT EXISTS categories (
  id bigserial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  label text NOT NULL,
  kind text NOT NULL DEFAULT 'page' CHECK (kind IN ('page', 'post', 'service')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_categories" ON categories;
CREATE POLICY "public_read_categories"
ON categories FOR SELECT
TO anon, authenticated
USING (true);

-- the core content table: every page, post, service page, legal page, shop page
CREATE TABLE IF NOT EXISTS documents (
  id bigserial PRIMARY KEY,
  path text NOT NULL UNIQUE,
  slug text NOT NULL,
  doc_type text NOT NULL CHECK (doc_type IN ('page', 'service', 'post', 'legal', 'shop')),
  layout text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  title text NOT NULL,
  description text,
  image text,
  category text,
  date date,
  hero jsonb,
  sections jsonb,
  body_html text,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS documents_status_idx ON documents (status);
CREATE INDEX IF NOT EXISTS documents_type_idx ON documents (doc_type);
CREATE INDEX IF NOT EXISTS documents_date_idx ON documents (date DESC NULLS LAST);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_published_documents" ON documents;
CREATE POLICY "public_read_published_documents"
ON documents FOR SELECT
TO anon, authenticated
USING (status = 'published');

DROP POLICY IF EXISTS "staff_read_all_documents" ON documents;
CREATE POLICY "staff_read_all_documents"
ON documents FOR SELECT
TO authenticated
USING (
  status = 'published'
  OR EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid())
);

DROP POLICY IF EXISTS "staff_insert_documents" ON documents;
CREATE POLICY "staff_insert_documents"
ON documents FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_update_documents" ON documents;
CREATE POLICY "staff_update_documents"
ON documents FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_delete_documents" ON documents;
CREATE POLICY "staff_delete_documents"
ON documents FOR DELETE
TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

-- revision history: one snapshot per save
CREATE TABLE IF NOT EXISTS document_revisions (
  id bigserial PRIMARY KEY,
  document_id bigint NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  revision int NOT NULL,
  data jsonb NOT NULL,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, revision)
);

CREATE INDEX IF NOT EXISTS document_revisions_doc_idx ON document_revisions (document_id, revision DESC);

ALTER TABLE document_revisions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_read_revisions" ON document_revisions;
CREATE POLICY "staff_read_revisions"
ON document_revisions FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_insert_revisions" ON document_revisions;
CREATE POLICY "staff_insert_revisions"
ON document_revisions FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

-- shop taxonomy
CREATE TABLE IF NOT EXISTS product_categories (
  id bigserial PRIMARY KEY,
  label text NOT NULL UNIQUE,
  description text,
  sort_order int NOT NULL DEFAULT 0
);

ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_product_categories" ON product_categories;
CREATE POLICY "public_read_product_categories"
ON product_categories FOR SELECT
TO anon, authenticated
USING (true);

-- shop products with INR/USD pricing
CREATE TABLE IF NOT EXISTS products (
  id bigserial PRIMARY KEY,
  key text NOT NULL UNIQUE,
  title text NOT NULL,
  category text,
  duration text,
  format text,
  summary text,
  details text,
  price_inr int,
  price_usd int,
  sort_order int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_published_products" ON products;
CREATE POLICY "public_read_published_products"
ON products FOR SELECT
TO anon, authenticated
USING (status = 'published');

DROP POLICY IF EXISTS "staff_read_all_products" ON products;
CREATE POLICY "staff_read_all_products"
ON products FOR SELECT
TO authenticated
USING (status = 'published' OR EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_insert_products" ON products;
CREATE POLICY "staff_insert_products"
ON products FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_update_products" ON products;
CREATE POLICY "staff_update_products"
ON products FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_delete_products" ON products;
CREATE POLICY "staff_delete_products"
ON products FOR DELETE
TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

-- gated recordings and placeholder routes.
-- video_url is PRIVATE: it is never granted to anon (see grants below).
CREATE TABLE IF NOT EXISTS restricted_items (
  id bigserial PRIMARY KEY,
  path text NOT NULL UNIQUE,
  title text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('recording', 'access', 'account', 'payment', 'form')),
  video_url text,
  access_note text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE restricted_items ENABLE ROW LEVEL SECURITY;

-- public page shell: everyone may read the row, but anon's column grant below
-- exposes only path/title/kind/sort_order, never video_url.
DROP POLICY IF EXISTS "public_read_restricted_shell" ON restricted_items;
CREATE POLICY "public_read_restricted_shell"
ON restricted_items FOR SELECT
TO anon, authenticated
USING (true);

-- WordPress URL compatibility: from → to
CREATE TABLE IF NOT EXISTS redirects (
  id bigserial PRIMARY KEY,
  from_path text NOT NULL UNIQUE,
  to_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE redirects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_redirects" ON redirects;
CREATE POLICY "public_read_redirects"
ON redirects FOR SELECT
TO anon, authenticated
USING (true);

-- keep updated_at fresh on mutable tables
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS documents_set_updated_at ON documents;
CREATE TRIGGER documents_set_updated_at
BEFORE UPDATE ON documents
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS products_set_updated_at ON products;
CREATE TRIGGER products_set_updated_at
BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- grants: public site reads via anon key.
-- restricted_items for anon is COLUMN-SCOPED: no video_url, no access_note.
GRANT SELECT ON site_settings, navigation, categories, documents,
  product_categories, products, redirects TO anon, authenticated;
GRANT SELECT (path, title, kind, sort_order) ON restricted_items TO anon;
GRANT SELECT ON restricted_items TO authenticated;
GRANT SELECT ON document_revisions TO authenticated;

-- staff writes go through the admin dashboard (future)
GRANT INSERT, UPDATE, DELETE ON documents, document_revisions, products,
  categories, redirects, restricted_items TO authenticated;
GRANT UPDATE ON site_settings, navigation TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
