# What We Offer

Without either environment variable, Vite runs the migrations in a temporary
in-memory Postgres database and includes only the anonymous catalog in the
preview. There is no local admin account or persistent storage in this mode.

## Connect a project

1. Apply the SQL files in `supabase/migrations` in filename order in the
   Supabase SQL editor, skipping migrations already applied. Alternatively
   use `supabase db push` with a linked project and matching migration history.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` and
   in your hosting build environment. Use the project URL and **publishable**
   or legacy anon key, never a secret or service-role key. Restart Vite or rebuild.
3. Create a confirmed email/password user in Supabase Authentication. Verify
   their user ID and run this in the SQL editor with that UUID:

   ```sql
   insert into public.admin_access (user_id, role, is_active)
   values ('REPLACE_WITH_USER_UUID', 'admin', true)
   on conflict (user_id) do update set is_active = true;
   ```

4. Sign in at `/admin`. Both active editor and admin roles can manage
   catalog content. Signing up alone grants no editing rights. To revoke
   access, set `is_active` to false on that user's row.
5. Review the sample retreats, events, durations and prices before publishing
   the site. Add HTTPS registration links or verify the fallback email in
   `src/content/site.json`. Email links start an inquiry, not a confirmed
   booking. Section bodies support `{domestic_price}` and `{international_price}`.
6. Serve `index.html` for SPA paths including `/admin`, `/what-we-offer`
   and `/what-we-offer/:slug`. Check a published offer and a draft in a
   signed-out browser. Drafts and offers with hidden parents must not appear.
