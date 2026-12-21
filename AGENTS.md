# du-web

React (Vite) port of the Devas Unlimited WordPress/Elementor site (devasunlimited.com).

## Commands
- `npm run dev` – dev server
- `npm run lint` – oxlint
- `npm run build` – production build to `dist/`
- `python3 scripts/convert_wp.py` – regenerate content from the WordPress export

## How it works
- `test/` (git-ignored, contains credentials) holds the WordPress export: `public_html/` and the SQL dump.
  `test/extracted/*.json` are tables parsed out of the SQL dump (wp_posts, wp_postmeta, wp_options, terms).
- `scripts/convert_wp.py` renders each page/post's `_elementor_data` to HTML and writes:
  - `public/content/<post_id>.html` (page bodies, fetched at runtime) and `public/content/footer.html`
  - `src/data/site.json` (routes, titles, menu tree from the "DU Menu", blog entries)
  - referenced uploads into `public/wp-content/uploads/`, icon fonts into `public/vendor/`
- Only real Devas Unlimited content is included (pages with ID >= 77000 plus privacy/contact, and all non-demo posts); Litho theme demo pages are skipped.
- `src/components/HtmlContent.jsx` injects page HTML and runs its inline scripts; timers and window/document
  listeners created by those scripts are disposed on navigation.
- Forms, payments (Razorpay/PayPal links), cart/checkout and login are static placeholders (see `src/components/Layout.jsx`).

## Deployment
SPA routing: the host must rewrite unknown paths to `/index.html`. Post URLs keep the WordPress format `/YYYY/MM/DD/slug/`.
