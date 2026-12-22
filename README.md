# Devas Unlimited – React site

React + Vite site for devasunlimited.com. All content lives in Supabase; the repo holds only
code, styles, migrations and static assets. See `AGENTS.md` for architecture and `supabase/`
for the schema.

```bash
npm install
cp .env.example .env   # fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

`npm run build` also prerenders published pages and `sitemap.xml` from the database.
Staff edit content at `/admin` (Supabase login + staff role).
