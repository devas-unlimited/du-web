/*
# Tighten grants and add staff write access for config tables

1. Plain-English explanation
   Supabase applies default broad table grants to the anon/authenticated roles, which
   partially defeated the intended column-level protection on restricted recordings.
   This migration revokes what the public visitor should never have, keeps the private
   video URL hidden from anonymous access, and gives staff (admin/editor users listed
   in staff_roles) write access to the site configuration tables so content can be
   managed without the service-role key.

2. Security changes
   - anon loses INSERT/UPDATE/DELETE on all content tables (RLS already blocked these;
     the grants now match policy intent — least privilege).
   - anon loses all access to document_revisions (staff-only table).
   - anon SELECT on restricted_items is column-scoped: path, title, kind, sort_order only.
     The private video_url and access_note columns are NOT readable anonymously.
   - New staff policies: authenticated users in staff_roles may insert/update/delete
     rows in site_settings, navigation, categories, product_categories, redirects and
     restricted_items (previously these tables were read-only for everyone).

3. Notes
   - No data changes. Safe to re-run (DROP POLICY IF EXISTS + conditional grants).
*/

-- anon: strip write privileges everywhere (RLS already blocks writes; grants follow policy intent)
REVOKE INSERT, UPDATE, DELETE ON documents, products, site_settings, navigation,
  categories, product_categories, redirects, restricted_items FROM anon;

-- anon: no access at all to revision history
REVOKE ALL ON document_revisions FROM anon;

-- anon: restricted recordings expose only the public page shell, never the video URL
REVOKE SELECT ON restricted_items FROM anon;
GRANT SELECT (path, title, kind, sort_order) ON restricted_items TO anon;

-- authenticated: explicit full read on restricted items (video_url included — gated access)
GRANT SELECT ON restricted_items TO authenticated;

-- staff write policies for configuration tables
DROP POLICY IF EXISTS "staff_insert_site_settings" ON site_settings;
CREATE POLICY "staff_insert_site_settings" ON site_settings FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_update_site_settings" ON site_settings;
CREATE POLICY "staff_update_site_settings" ON site_settings FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_delete_site_settings" ON site_settings;
CREATE POLICY "staff_delete_site_settings" ON site_settings FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_insert_navigation" ON navigation;
CREATE POLICY "staff_insert_navigation" ON navigation FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_update_navigation" ON navigation;
CREATE POLICY "staff_update_navigation" ON navigation FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_delete_navigation" ON navigation;
CREATE POLICY "staff_delete_navigation" ON navigation FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_write_categories" ON categories;
CREATE POLICY "staff_write_categories" ON categories FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_update_categories" ON categories;
CREATE POLICY "staff_update_categories" ON categories FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_delete_categories" ON categories;
CREATE POLICY "staff_delete_categories" ON categories FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_insert_product_categories" ON product_categories;
CREATE POLICY "staff_insert_product_categories" ON product_categories FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_update_product_categories" ON product_categories;
CREATE POLICY "staff_update_product_categories" ON product_categories FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_delete_product_categories" ON product_categories;
CREATE POLICY "staff_delete_product_categories" ON product_categories FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_insert_redirects" ON redirects;
CREATE POLICY "staff_insert_redirects" ON redirects FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_update_redirects" ON redirects;
CREATE POLICY "staff_update_redirects" ON redirects FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_delete_redirects" ON redirects;
CREATE POLICY "staff_delete_redirects" ON redirects FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_insert_restricted_items" ON restricted_items;
CREATE POLICY "staff_insert_restricted_items" ON restricted_items FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_update_restricted_items" ON restricted_items;
CREATE POLICY "staff_update_restricted_items" ON restricted_items FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));

DROP POLICY IF EXISTS "staff_delete_restricted_items" ON restricted_items;
CREATE POLICY "staff_delete_restricted_items" ON restricted_items FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM staff_roles sr WHERE sr.user_id = auth.uid()));
