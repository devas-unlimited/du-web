/*
# Allow active catalog administrators to read drafts

1. Purpose
- Extends the What We Offer catalog permissions so authorized administrators can manage unpublished content.

2. Security changes
- Adds one SELECT policy per catalog table for authenticated users with an active `admin_access` row.
- Public published-only policies remain unchanged.
- `admin_access` remains readable only by the current authenticated user.
*/

DROP POLICY IF EXISTS "Admins can read all offer categories" ON public.offer_categories;
CREATE POLICY "Admins can read all offer categories"
  ON public.offer_categories FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Admins can read all service groups" ON public.offer_service_groups;
CREATE POLICY "Admins can read all service groups"
  ON public.offer_service_groups FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Admins can read all offers" ON public.offers;
CREATE POLICY "Admins can read all offers"
  ON public.offers FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));
