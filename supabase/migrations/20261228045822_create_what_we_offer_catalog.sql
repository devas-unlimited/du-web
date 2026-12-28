/*
# Create the What We Offer catalog

1. Purpose
- Adds a database-backed catalog for the new What We Offer page.
- Visitors can browse published Services, Retreats, and Events without signing in.
- Authorized administrators can manage catalog categories, service groups, and offers from the admin area.

2. New tables
- `offer_categories`
  - `id`: stable UUID primary key.
  - `slug`: unique URL-safe identifier.
  - `name`: public category name such as Services, Retreats, or Events.
  - `description`: public category introduction.
  - `category_type`: constrained to service, retreat, or event.
  - `delivery_mode`: public delivery description.
  - `sort_order`: display ordering.
  - `is_published`: whether the category is visible publicly.
- `offer_service_groups`
  - `id`: stable UUID primary key.
  - `category_id`: parent Services category.
  - `slug`: unique URL-safe identifier.
  - `name`: service grouping such as Attune To The Devas.
  - `description`: public group introduction.
  - `sort_order`: display ordering.
  - `is_published`: whether the group is visible publicly.
- `offers`
  - `id`: stable UUID primary key.
  - `category_id`: parent category.
  - `service_group_id`: optional parent service group.
  - `slug`: unique URL-safe identifier.
  - `title`: public offer name.
  - `summary`: short card copy.
  - `description`: detailed introductory copy.
  - `delivery_mode`, `audience`, `location`, `duration_text`: booking information.
  - `domestic_price`, `international_price`: display pricing.
  - `image_url`: optional public image.
  - `details`: structured JSON sections and bullet points for the detail page.
  - `sort_order`: display ordering.
  - `is_published`: whether the offer is visible publicly.
  - `created_at`, `updated_at`: audit timestamps.
- `admin_access`
  - `user_id`: authenticated Supabase user allowed to manage the catalog.
  - `role`: admin or editor.
  - `is_active`: allows access to be disabled without deleting the record.
  - `created_at`: audit timestamp.

3. Security
- Row level security is enabled on every new table.
- Anonymous and authenticated visitors can SELECT published catalog rows only.
- Only authenticated users listed in active `admin_access` rows can insert, update, or delete catalog content.
- Administrators can read only their own access row.
- No client-side role flag is trusted for authorization.
- Grants are limited to the operations used by the public page and admin dashboard.

4. Seed content
- Seeds the five requested Services groups.
- Seeds the requested services including Goddess Tara Healing, Meet Your Mahadoots Online, Speak To Your Body Deva, Akashic Records readings, Deva Session, Divine Guidance Classes, Cutting The Ties That Bind Classes, and Naad Sadhana Classes.
- Seeds initial offline Retreat and online Event examples so every tab has usable content.
- Seed inserts use stable slugs and do not overwrite later admin edits when this migration is safely re-run.

5. Important notes
- A Supabase Auth user must be added to `admin_access` by the project owner before that person can use the admin dashboard. This avoids granting management access to every person who signs up.
- Content is soft-published with `is_published`; no delete is needed for routine hiding.
*/

CREATE TABLE IF NOT EXISTS public.offer_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category_type text NOT NULL CHECK (category_type IN ('service', 'retreat', 'event')),
  delivery_mode text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.offer_service_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.offer_categories(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.offer_categories(id) ON DELETE CASCADE,
  service_group_id uuid REFERENCES public.offer_service_groups(id) ON DELETE SET NULL,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  delivery_mode text NOT NULL DEFAULT '',
  audience text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  duration_text text NOT NULL DEFAULT '',
  domestic_price text NOT NULL DEFAULT '',
  international_price text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  details jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_access (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'editor' CHECK (role IN ('admin', 'editor')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS offer_categories_public_order_idx
  ON public.offer_categories (is_published, sort_order);
CREATE INDEX IF NOT EXISTS offer_service_groups_category_order_idx
  ON public.offer_service_groups (category_id, is_published, sort_order);
CREATE INDEX IF NOT EXISTS offers_category_order_idx
  ON public.offers (category_id, is_published, sort_order);
CREATE INDEX IF NOT EXISTS offers_service_group_order_idx
  ON public.offers (service_group_id, is_published, sort_order);

ALTER TABLE public.offer_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_service_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_access ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.offer_categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.offer_categories TO authenticated;
GRANT SELECT ON public.offer_service_groups TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.offer_service_groups TO authenticated;
GRANT SELECT ON public.offers TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.offers TO authenticated;
GRANT SELECT ON public.admin_access TO authenticated;

DROP POLICY IF EXISTS "Public can read published offer categories" ON public.offer_categories;
CREATE POLICY "Public can read published offer categories"
  ON public.offer_categories FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Admins can manage offer categories" ON public.offer_categories;
CREATE POLICY "Admins can manage offer categories"
  ON public.offer_categories FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Admins can update offer categories" ON public.offer_categories;
CREATE POLICY "Admins can update offer categories"
  ON public.offer_categories FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Admins can delete offer categories" ON public.offer_categories;
CREATE POLICY "Admins can delete offer categories"
  ON public.offer_categories FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Public can read published service groups" ON public.offer_service_groups;
CREATE POLICY "Public can read published service groups"
  ON public.offer_service_groups FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.offer_categories
      WHERE offer_categories.id = offer_service_groups.category_id
      AND offer_categories.is_published = true
    )
  );

DROP POLICY IF EXISTS "Admins can insert service groups" ON public.offer_service_groups;
CREATE POLICY "Admins can insert service groups"
  ON public.offer_service_groups FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Admins can update service groups" ON public.offer_service_groups;
CREATE POLICY "Admins can update service groups"
  ON public.offer_service_groups FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Admins can delete service groups" ON public.offer_service_groups;
CREATE POLICY "Admins can delete service groups"
  ON public.offer_service_groups FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Public can read published offers" ON public.offers;
CREATE POLICY "Public can read published offers"
  ON public.offers FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.offer_categories
      WHERE offer_categories.id = offers.category_id
      AND offer_categories.is_published = true
    )
  );

DROP POLICY IF EXISTS "Admins can insert offers" ON public.offers;
CREATE POLICY "Admins can insert offers"
  ON public.offers FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Admins can update offers" ON public.offers;
CREATE POLICY "Admins can update offers"
  ON public.offers FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Admins can delete offers" ON public.offers;
CREATE POLICY "Admins can delete offers"
  ON public.offers FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_access WHERE user_id = auth.uid() AND is_active = true));

DROP POLICY IF EXISTS "Admins can read their access" ON public.admin_access;
CREATE POLICY "Admins can read their access"
  ON public.admin_access FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

INSERT INTO public.offer_categories (slug, name, description, category_type, delivery_mode, sort_order)
VALUES
  ('services', 'Services', 'Personal guidance and spiritual practices offered online or in person at our office.', 'service', 'Online or offline at the Devas Unlimited office', 1),
  ('retreats', 'Retreats', 'Offline journeys, retreats, meditations, programmes, and sacred gatherings in India and abroad.', 'retreat', 'Offline only', 2),
  ('events', 'Events', 'Online gatherings and shared spiritual experiences for our wider community.', 'event', 'Online only', 3)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offer_service_groups (category_id, slug, name, description, sort_order)
SELECT id, 'attune-to-the-devas', 'Attune To The Devas', 'Sessions that open a conscious connection with the Devas and sacred divine energies.', 1 FROM public.offer_categories WHERE slug = 'services'
ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.offer_service_groups (category_id, slug, name, description, sort_order)
SELECT id, 'devic-angelic-guidance', 'Devic/Angelic Guidance', 'Receive grounded insight and perspective through the Devic and Angelic realms.', 2 FROM public.offer_categories WHERE slug = 'services'
ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.offer_service_groups (category_id, slug, name, description, sort_order)
SELECT id, 'spiritual-practice', 'Spiritual Practice', 'Classes and practices to help you build a steady inner connection.', 3 FROM public.offer_categories WHERE slug = 'services'
ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.offer_service_groups (category_id, slug, name, description, sort_order)
SELECT id, 'energy-cleansing', 'Energy Cleansing', 'Individual sessions to restore clarity, balance, and energetic ease.', 4 FROM public.offer_categories WHERE slug = 'services'
ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.offer_service_groups (category_id, slug, name, description, sort_order)
SELECT id, 'spaces-cleansing', 'Spaces Cleansing', 'Intentional cleansing for homes, workspaces, and environments.', 5 FROM public.offer_categories WHERE slug = 'services'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, service_group_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT c.id, g.id, 'goddess-tara-healing', 'Goddess Tara Healing - Purification with the 21 Taras', 'A sacred purification session guided by the compassionate energy of the 21 Taras.', 'A focused individual session for clearing, renewal, and reconnecting with the protective and compassionate presence of Goddess Tara.', 'Online or offline at the Devas Unlimited office', 'Individual person', '60 Minutes', 'Contact us', 'Contact us', 1, $$[{"heading":"A sacred purification","body":"Receive guided support to release what no longer serves and create space for clarity, compassion, and renewal.","bullets":["Individual guidance","Purification with the 21 Taras","Practical integration after the session"]}]$$::jsonb
FROM public.offer_categories c, public.offer_service_groups g WHERE c.slug = 'services' AND g.slug = 'attune-to-the-devas'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, service_group_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT c.id, g.id, 'meet-your-mahadoots-online', 'Meet Your Mahadoots Online', 'Meet the Mahadoots who can support your inner journey and spiritual practice.', 'An online individual session to receive guidance and a personal connection with your Mahadoots.', 'Online via Zoom', 'Individual person', '60 Minutes', 'Contact us', 'Contact us', 2, $$[{"heading":"Meet your Mahadoots","body":"A personal introduction to the Mahadoots and the qualities they bring to your path.","bullets":["Online individual session","Guided connection","Support for your ongoing practice"]}]$$::jsonb
FROM public.offer_categories c, public.offer_service_groups g WHERE c.slug = 'services' AND g.slug = 'attune-to-the-devas'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, service_group_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT c.id, g.id, 'speak-to-your-body-deva', 'Speak To Your Body Deva', 'Connect with the conscious intelligence that guides your body, health, and wellbeing.', 'Your body carries deep wisdom. In this 45-minute session, receive personal insights about the habits, emotions, and lifestyle patterns that influence your wellbeing.', 'Online via Zoom', 'Individual person', '45 Minutes', '₹3,500', '$70 USD', 3, $$[{"heading":"Your Body Holds Deep Wisdom","body":"Through our unique Speak to Your Body Deva service, you connect directly with the conscious spirit that guides your physical form. This allows you to receive insights about your health, habits, emotions, and lifestyle patterns that no external assessment can fully provide.","bullets":[]},{"heading":"Deep Insights Into Your Unique Health Blueprint","body":"Explore how different aspects of your life are influencing your overall wellness.","bullets":["Dietary impact assessment","Physical activity guidance","Emotional and mental health connections","Personalized recommendations just for you"]},{"heading":"What to Expect in Your Session","body":"A grounded, sacred conversation with practical insights you can apply immediately.","bullets":["Sacred connection with your Body Deva","Understanding how lifestyle impacts your health","Direct communication answering your questions","Insights unique to your body's needs"]},{"heading":"Who Will Benefit Most","body":"This session is for people ready to listen more deeply to their body's signals.","bullets":["Those feeling disconnected from their body's signals","Individuals seeking deeper health guidance","People ready to make conscious lifestyle changes","Anyone interested in intuitive wellness approaches"]},{"heading":"Sample Questions Your Body Deva Can Address","body":"Bring your own questions or explore themes such as these.","bullets":["What foods support my healing right now?","How is stress affecting my body?","What type of movement benefits me most?","What emotional patterns impact my health?"]},{"heading":"A note on care","body":"This service complements but does not replace professional medical care. Always consult healthcare providers for medical concerns.","bullets":[]}]$$::jsonb
FROM public.offer_categories c, public.offer_service_groups g WHERE c.slug = 'services' AND g.slug = 'attune-to-the-devas'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, service_group_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT c.id, g.id, 'foundational-akashic-records-reading', 'Foundational Akashic Records Reading', 'A foundational reading for clarity, reflection, and conscious direction.', 'Explore the wisdom held within your Akashic Records and receive guidance for the themes currently unfolding in your life.', 'Online or offline at the Devas Unlimited office', 'Individual person', '60 Minutes', 'Contact us', 'Contact us', 1, $$[{"heading":"A doorway into your records","body":"Receive a grounded introduction to the Akashic Records and the insights they hold for your present journey.","bullets":["Foundational guidance","Personal questions welcome","Clear next steps"]}]$$::jsonb
FROM public.offer_categories c, public.offer_service_groups g WHERE c.slug = 'services' AND g.slug = 'devic-angelic-guidance'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, service_group_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT c.id, g.id, 'advanced-akashic-record-reading', 'Advanced Akashic Record Reading', 'A deeper Akashic Records session for ongoing inner work and self discovery.', 'Continue your exploration with a more focused reading for complex themes, patterns, and the next stage of your personal journey.', 'Online or offline at the Devas Unlimited office', 'Individual person', '90 Minutes', 'Contact us', 'Contact us', 2, $$[{"heading":"For deeper exploration","body":"This session creates space for the questions and patterns that need more time, context, and care.","bullets":["Focused exploration","Deeper pattern work","Personal integration guidance"]}]$$::jsonb
FROM public.offer_categories c, public.offer_service_groups g WHERE c.slug = 'services' AND g.slug = 'devic-angelic-guidance'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, service_group_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT c.id, g.id, 'deva-session', 'Deva Session', 'A personal session for receiving guidance and support from the Devas.', 'A devotional and reflective session designed around the questions and intentions you bring.', 'Online or offline at the Devas Unlimited office', 'Individual person', '60 Minutes', 'Contact us', 'Contact us', 3, $$[{"heading":"Guidance with care","body":"Bring what is alive for you and receive a sincere, grounded space for reflection and guidance.","bullets":["Personal session","Questions shaped around your needs","Practical integration"]}]$$::jsonb
FROM public.offer_categories c, public.offer_service_groups g WHERE c.slug = 'services' AND g.slug = 'devic-angelic-guidance'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, service_group_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT c.id, g.id, 'divine-guidance-classes', 'Divine Guidance Classes', 'Learn practices for listening inward and working with divine guidance.', 'A supportive learning space for developing discernment, devotion, and a steady personal spiritual practice.', 'Online or offline at the Devas Unlimited office', 'Individual person or small group', 'Series format', 'Contact us', 'Contact us', 1, $$[{"heading":"A practice you can return to","body":"Build a grounded relationship with guidance through learning, reflection, and consistent practice.","bullets":["Guided learning","Reflective exercises","Support for ongoing practice"]}]$$::jsonb
FROM public.offer_categories c, public.offer_service_groups g WHERE c.slug = 'services' AND g.slug = 'spiritual-practice'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, service_group_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT c.id, g.id, 'cutting-the-ties-that-bind-classes', 'Cutting The Ties That Bind Classes', 'A guided practice for understanding and releasing limiting energetic ties.', 'Explore a conscious approach to noticing attachments, patterns, and ties that no longer support your growth.', 'Online or offline at the Devas Unlimited office', 'Individual person or small group', 'Series format', 'Contact us', 'Contact us', 2, $$[{"heading":"Release with awareness","body":"Create space for a more conscious relationship with the patterns and connections shaping your life.","bullets":["Guided classes","Reflective practice","Integration support"]}]$$::jsonb
FROM public.offer_categories c, public.offer_service_groups g WHERE c.slug = 'services' AND g.slug = 'spiritual-practice'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, service_group_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT c.id, g.id, 'naad-sadhana-classes', 'Naad Sadhana Classes', 'Explore the transformative practice of sound, vibration, and devotional awareness.', 'Learn to use sound as a pathway into presence, stillness, and deeper spiritual connection.', 'Online or offline at the Devas Unlimited office', 'Individual person or small group', 'Series format', 'Contact us', 'Contact us', 3, $$[{"heading":"The practice of sacred sound","body":"Discover how attentive sound practice can support stillness, presence, and devotion.","bullets":["Guided sound practice","Accessible learning","Ongoing integration"]}]$$::jsonb
FROM public.offer_categories c, public.offer_service_groups g WHERE c.slug = 'services' AND g.slug = 'spiritual-practice'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, slug, title, summary, description, delivery_mode, audience, location, duration_text, domestic_price, international_price, sort_order, details)
SELECT id, 'sacred-international-retreats', 'Sacred International Retreats', 'Travel with intention through spiritual retreats and sacred destinations around the world.', 'Offline journeys that bring people together for reflection, connection, meditation, and self discovery in extraordinary places.', 'Offline only', 'Community gathering', 'International destinations', 'Multi-day retreat', 'Contact us', 'Contact us', 1, $$[{"heading":"A journey beyond the everyday","body":"International retreats combine meaningful travel with sacred practice, shared learning, and time to turn inward.","bullets":["Sacred destinations","Meditation and reflection","Community connection","Details announced by retreat"]}]$$::jsonb
FROM public.offer_categories WHERE slug = 'retreats'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, slug, title, summary, description, delivery_mode, audience, location, duration_text, domestic_price, international_price, sort_order, details)
SELECT id, 'domestic-meditation-retreats', 'Domestic Meditation Retreats', 'Come together for meditation, spiritual practice, and shared inner work in India.', 'Offline retreats and programmes held in different parts of India for people seeking renewal, community, and a deeper connection with their practice.', 'Offline only', 'Community gathering', 'Different locations across India', 'Weekend or multi-day retreat', 'Contact us', 'Contact us', 2, $$[{"heading":"Practice in community","body":"Step away from the pace of daily life and join a carefully held offline space for meditation and connection.","bullets":["Meditation programmes","Shared spiritual practice","Offline community","Location announced with each retreat"]}]$$::jsonb
FROM public.offer_categories WHERE slug = 'retreats'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT id, 'online-satsang-and-sadhana', 'Online Satsang & Sadhana', 'Come together online for satsang, guided practice, and shared spiritual learning.', 'Online events where the wider Devas Unlimited community can gather, listen, practice, and connect from wherever they are.', 'Online only', 'Community gathering', 'Single session or series', 'Contact us', 'Contact us', 1, $$[{"heading":"Together, online","body":"Join a shared online space for spiritual conversation, practice, and community connection.","bullets":["Live online gathering","Guided practice","Community participation","Schedule announced for each event"]}]$$::jsonb
FROM public.offer_categories WHERE slug = 'events'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offers (category_id, slug, title, summary, description, delivery_mode, audience, duration_text, domestic_price, international_price, sort_order, details)
SELECT id, 'online-special-programmes', 'Online Special Programmes', 'Seasonal online programmes and gatherings created around a shared intention.', 'Online events for many people to participate together in focused programmes, guided sessions, and special spiritual occasions.', 'Online only', 'Community gathering', 'Single session or series', 'Contact us', 'Contact us', 2, $$[{"heading":"A shared online experience","body":"Participate from home in a considered online programme held for the wider community.","bullets":["Online group participation","Seasonal themes","Guided sessions","Details announced with each programme"]}]$$::jsonb
FROM public.offer_categories WHERE slug = 'events'
ON CONFLICT (slug) DO NOTHING;
