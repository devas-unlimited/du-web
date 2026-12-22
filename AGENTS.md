# du-web

React (Vite) site for Devas Unlimited (devasunlimited.com), migrated off WordPress/Elementor.

## Commands
- `npm run dev` – dev server (`/styleguide/` shows the design system, dev only)
- `npm run lint` – oxlint
- `npm run build` – production build to `dist/`
- `npm run extract [name...]` – regenerate migrated content from the legacy export (`scripts/extract/`)
- `python3 scripts/convert_wp.py` – regenerate the legacy export (`test/legacy/`) from the WordPress dump
- `node scripts/check-content.mjs` – validate content and legacy URL coverage

## Architecture
- **Content (source of truth)**: `content/`
  - `site.json` (name, contact, social, footer), `navigation.json` (header menu)
  - `pages/*.yaml`, `services/*.yaml` – block pages: `title`, `path`, `layout`, `description`, `image`, `hero`
    and `sections[]` (eyebrow, title, Markdown `body`, image, gallery, cards, faq, facts, video, map, actions, form)
  - `posts/*.md`, `pages/*.md` – Markdown with YAML frontmatter (blog posts, policies)
  - `shop.yaml` (recordings store), `restricted.yaml` (gated recordings + payment/account placeholders)
- Compiled at build time by `vite-plugin-content.js`: `?meta` imports give small metadata for routing/listings,
 full documents are code-split per page; Markdown fields (`body`, `answer`, `details`) become HTML.
- Legal policies (`layout: legal` or `static: true`) stay in Markdown. Editorial pages, services, posts, and shop
 products are overlaid from Supabase when a published row exists (`src/content/`). `/admin` edits that database.
- `npm run build` also prerenders public HTML, `sitemap.xml`, and `dist/404.html`.
- **Templates**: `src/pages/ContentPage.jsx` resolves a path to a document and picks BlockPage, PostPage,
  MarkdownPage, ShopPage or RestrictedPage (unknown slugs redirect like WordPress did). `/services/` and `/blog/`
  are React pages built from the content index.
- **Design system**: `src/styles/tokens.css`, `src/components/ui/`, block renderers in `src/components/blocks/`.
  Fonts are self-hosted via @fontsource; icons via `public/vendor/fontawesome`.
- **Images**: `public/wp-content/uploads/` holds only uploads referenced by content (WebP, max 1920px).
- Forms, payments (Razorpay/PayPal), checkout and login are placeholders (`src/components/Layout.jsx`).

## Content pipeline (one-off migration tooling)
- `test/` is git-ignored (WordPress export with credentials). `python3 scripts/convert_wp.py` renders it into
  `test/legacy/` (HTML per page, site.json, uploads).
- `npm run extract [legal pages posts lists shop assets]` turns that into `content/` and syncs/optimises images.
  Re-running overwrites `content/` – once content is edited by hand, stop re-extracting.
- `node scripts/check-content.mjs` validates content and that every legacy URL still resolves.

## Migration plan
1. Foundation: design system, content layer, header/footer (done)
2. All pages, posts, shop migrated to content + templates; legacy HTML/jQuery removed; WebP images; sitemap (done)
3. Supabase forms (contact, newsletter, registrations)

## Deployment
SPA routing: the host must rewrite unknown paths to `/index.html`. Post URLs keep the WordPress format `/YYYY/MM/DD/slug/`.
