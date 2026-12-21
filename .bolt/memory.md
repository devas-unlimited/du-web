# Project memory

## Product intent & audience

- Content-driven website (pages, services, blog, events/retreats, recording shop, gated recordings, pricing) migrating from file-based content to Supabase as the single source of truth.
- Audience includes public visitors and authenticated customers with access to restricted recordings; a future admin dashboard is planned for non-technical staff.
- Prior site was WordPress; 273 legacy WordPress URLs must keep resolving (redirects table).

## Brand personality & voice

- Not yet explicitly defined; existing site content/tone is preserved verbatim through migration.

## Visual design & UX direction

- Existing React frontend is retained as-is: `BlockPage`, `BlockHero`, `BlockSection`, `ShopPage`, `RestrictedPage`, `PostPage`, `MarkdownPage`, page layouts, styling, responsive design, URL structure, related-service recommendations.
- Explicit instruction: do not redesign or rebuild frontend components; only the content-loading layer changes (`src/content/index.js` is the seam).
- Content model is block/section-based (hero + sections JSONB), rendered by block components.

## Decisions, constraints & rationale

- Framework: Vite + React. No hybrid architecture — YAML/Markdown/content JSON files will be fully removed after verification; `vite-plugin-content.js` and its deps (`yaml`, `marked`, `turndown`, etc.) to be removed unless still used.
- Generic normalized schema (no table per page): `documents` (path unique, type, layout, status draft/published/archived, published_at, hero JSONB, body_html, sections JSONB), `document_revisions`, `products` (price_inr/price_usd), `product_categories`, `restricted_items` (private video_url, access rules), `site_settings`, `navigation` (JSONB), `categories`, `redirects`, `media_assets`, `staff_roles` via profiles.role (admin/editor). FAQ handled inside sections JSONB (pending user approval of standalone table).
- Content loader becomes async Supabase client exposing the same interface (`documents`, `findDocument`, `loadDocument`, `posts`, `services`, `navigation`, `site`, `findRestricted`); lightweight index query cached per session, full bodies fetched per route — avoid fetching whole DB per visit.
- RLS: public read only for published content; writes restricted to admin/editor roles; restricted items readable only by authenticated users with valid access; service-role keys never in frontend.
- SEO/perf: preserve URLs, canonical tags, structured data, social previews; sitemap generated at build from DB; build-time pre-rendering proposed as deferred follow-up (decision point raised, unanswered).
- Migration plan: git init + backup commit → schema + RLS → one-off import script replicating current Markdown/YAML rendering byte-identically → swap content layer → verify (lint/build, URL checks incl. 273 legacy URLs, content diff) → delete old files. No production deploy or WordPress changes without approval.
- Migration status: schema + plan proposed, awaiting user approval (schema details, pre-rendering timing) before implementation.

## Open questions & assumptions

- Awaiting approval of: proposed schema (incl. standalone `faqs`/`media_assets` tables now vs later) and whether build-time pre-rendering happens now or later.
- Current repo is not yet a git repository (backup via initial commit planned).
- Mobile/desktop visual verification requires user or preview tool (no screenshot capability).
- `sharp` dependency removal depends on whether it is used outside content processing.