# du-web

React (Vite) site for Devas Unlimited (devasunlimited.com), being migrated off WordPress/Elementor.

## Commands
- `npm run dev` – dev server (`/styleguide/` shows the design system, dev only)
- `npm run lint` – oxlint
- `npm run build` – production build to `dist/`
- `npm run extract [name...]` – regenerate migrated content from the legacy export (`scripts/extract/`)
- `python3 scripts/convert_wp.py` – regenerate the legacy HTML export from the WordPress dump

## Architecture
- **Content (source of truth for migrated pages)**: `content/`
  - `site.json` (name, contact, social, footer), `navigation.json` (header menu)
  - `pages/*.md` – Markdown with YAML frontmatter (`title`, `path`, `layout`, `description`)
  - Markdown is compiled at build time by `vite-plugin-content.js` (`file.md?meta` → frontmatter, `file.md` → HTML,
    code-split). `src/content/index.js` indexes documents by `path`.
- **Design system**: `src/styles/tokens.css` (colours, type, spacing), `src/components/ui/` (Button, Section,
  SectionHeading, PageHero, Card, FactGrid, Prose, Accordion, Testimonial, PricingTable, Gallery, CtaBand, FormPlaceholder).
  Fonts are self-hosted via @fontsource (Poppins body, Cormorant Garamond display).
- **Routing**: `src/pages/ContentPage.jsx` renders a `content/` document when one matches the path, otherwise falls
  back to the legacy page.
- **Legacy (to be removed as pages are migrated)**: `public/content/<id>.html` + `src/data/site.json`, produced by
  `scripts/convert_wp.py` from `test/` (git-ignored WordPress export with credentials). `HtmlContent.jsx` injects that
  HTML and runs its scripts, disposing their timers/listeners on navigation. `src/styles/legacy.css` styles it.
- Forms, payments (Razorpay/PayPal), cart and login are placeholders (`src/components/Layout.jsx`); forms will move to Supabase.

## Migration plan
1. Foundation: design system, content layer, header/footer, extraction framework, legal pages (done)
2. Templates + content: service, event, article/blog pages; one-off pages (home, who we are, contact, gallery, ...)
3. Supabase forms (contact, newsletter, registrations)
4. Cleanup: drop legacy HTML/jQuery/CDN scripts, SEO meta, sitemap, image optimisation

## Deployment
SPA routing: the host must rewrite unknown paths to `/index.html`. Post URLs keep the WordPress format `/YYYY/MM/DD/slug/`.
