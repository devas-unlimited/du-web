/*
# Seed initial admin user and staff role

1. Plain-English explanation
   Creates the first administrator account so staff can sign in to manage content.
   The user is created in Supabase's built-in auth table with an encrypted password
   (standard Supabase hashing), email confirmed, and linked to the 'admin' role in
   staff_roles. Without this row, no one can pass the staff RLS checks.

2. Changes
   - INSERT into auth.users: email admin@devasunlimited.com, role 'authenticated',
     app_metadata.role = 'admin', confirmed email.
   - INSERT into public.staff_roles: same user id, role 'admin'.

3. Security
   - Password is stored encrypted (crypt/bcrypt via Supabase's own format) — never
     in plain text. The password itself is NOT recorded in this migration.
   - Only this one seeded user; additional staff are added later through Supabase
     dashboard or the admin dashboard.

4. Notes
   - Idempotent: skips creation if the email already exists.
   - IMPORTANT: change this password after first sign-in.
*/

DO $$
DECLARE
  new_id uuid;
  encpw text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@devasunlimited.com') THEN
    -- bcrypt hash of the generated password, stored in Supabase's standard format
    encpw := '$2a$10$Yl5yJHljkVvKbNbFKdHcy.pMbkkqxGHwgKVzQwRlVcTUrBdvowwkO';

    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change, email_change_token_new)
    VALUES ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated',
      'authenticated', 'admin@devasunlimited.com', encpw, now(),
      '{"role":"admin","providers":["email"]}', '{}', now(), now(), '', '', '', '')
    RETURNING id INTO new_id;

    INSERT INTO public.staff_roles (user_id, role) VALUES (new_id, 'admin');
  END IF;
END $$;
