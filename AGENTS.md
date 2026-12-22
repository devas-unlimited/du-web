# du-web

React (Vite) site for Devas Unlimited (devasunlimited.com), migrated off WordPress/Elementor.
**Supabase is the single source of truth.** There are no content files in the repo.

## Commands
- `npm run dev` – dev server (requires `.env` with `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`)
- `npm run lint` – oxlint
- `npm test` – node:test unit tests
- `npm run build` – Vite build + `scripts/prerender.mjs` (fetches published docs from Supabase,
  writes per-route HTML + `sitemap.xml`; skips with a warning if the DB is empty/unreachable,
  set `REQUIRE_PRERENDER=1` to make that a hard failure)

## Data model (Supabase)
- `documents` – every page/post/service/policy: unique `path`, `doc_type` (page/service/post/legal/shop),
  `layout`, `status`, `hero`/`sections` JSONB (block pages) or `body_html`/`body_source` (posts, policies),
  SEO fields, publish scheduling. `document_revisions` snapshots every save.
- `announcements` + `announcement_categories` – the `/whats-new/` feed; `publish_at`/`expires_at`
  schedule visibility. Tabs come from the categories table.
- `events` – `/events-page/`: one row per event/retreat. Upcoming vs past is derived from
  `start_date`/`end_date`; `recording_path` links past events to gated recording pages.
- `products` + `product_categories` – `/shop_us/` recordings with INR/USD prices.
- `documents` with `doc_type='post'` – the blog; `/blog/` paginates server-side.
- `restricted_items` – gated recording/payment/account placeholder routes (`video_url` is
  never granted to anon; playback goes through `recording_playback` + `entitlements`).
- `site_settings`, `navigation` (single rows), `categories`, `redirects` (WordPress URL compat),
  `media_assets`, `staff_roles`, `staff_activity`, `content_state` (version bumped by triggers
  to invalidate the public catalogue cache).
- RLS: anon/authenticated read published content only; writes require a `staff_roles` row
  (`has_staff_role()`); service_role only in scripts/functions.

## Frontend architecture
- `src/lib/supabase.js` – `supabase` (user session, admin) and `publicDb` (anon-only client for
  public reads; a signed-in admin still sees the public site as a visitor).
- `src/content/remote.js` – catalogue fetch (documents index, nav, settings, restricted, redirects)
  + `fetchDocumentBody`; `src/content/cache.js` – sessionStorage catalogue cache keyed on
  `content_state.version`.
- `src/content/queries.js` – listing queries (`fetchEvents`, `fetchAnnouncements`,
  `fetchShop`, `fetchPosts`); `src/lib/useQuery.js` – async load states.
- `src/pages/ContentPage.jsx` – resolves URL → redirect → document → template by `layout`
  (`shop|blog|events|whats-new` → `ListingPage` + component; `post` → PostPage; `legal` →
  MarkdownPage; else BlockPage) → restricted item → 404.
- Listing pages keep hero/section intro copy in their `documents` row; the lists come from tables.
- `/admin/*` – staff dashboard (Supabase auth + staff_roles): document editor with revisions,
  `ListingEditor` for events/announcements/products and their category tables, navigation, media.
- Design system: `src/styles/tokens.css`, `src/components/ui/`; images in `public/wp-content/`.
- Forms, payments, checkout and login remain placeholders (`src/components/Layout.jsx`).

## Database changes
- Migrations live in `supabase/migrations/` and apply in filename order. Apply via the Supabase
  dashboard SQL editor or `supabase db push`. `20261222130100_import_site_content.sql` is the
  one-off import of the old `content/` files – it is INSERT-only (`ON CONFLICT DO NOTHING`), so it
  never overwrites rows already edited in the admin.
- The retired file-based pipeline (`content/`, extract scripts, content plugin) is archived in the
  git-ignored `test/pre-supabase/` – do not restore it; edit content via `/admin` or SQL.

## Deployment
SPA routing: the host must rewrite unknown paths to `/index.html` (`dist/_redirects` is generated).
Post URLs keep the WordPress format `/YYYY/MM/DD/slug/`; legacy slug-only URLs redirect via `redirects`.
