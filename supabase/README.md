## Google sign-in and member profiles

1. Apply `20261228150000_user_profiles.sql` with the other migrations.
2. In Google Cloud, create a **Web application** OAuth client. Add the website
   origin and `http://localhost:5173` as JavaScript origins. Set the authorized
   redirect URI to `https://heobmgeobjzstpbxbgod.supabase.co/auth/v1/callback`.
3. In Supabase Authentication > Providers > Google, enable Google and enter the
   client ID and secret there. Never add the Google secret to `VITE_*` or Git.
4. In Authentication > URL Configuration set Site URL to the deployed origin
   and allow `http://localhost:5173/account` and the deployed site's `/account`
   URL. If the Google app is in testing, add your test accounts in Google Cloud.
5. Sign in from `/account`, complete the four fields and sign out. Sign in again
   in the same browser to verify you see your saved profile, not the form.

Only active `admin` users can open `/admin/users`. Profile suspension prevents
member edits; it does not ban a Supabase Auth identity or change staff roles.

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
