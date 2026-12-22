/*
# Fix function search path

1. Plain-English explanation
   Pins the search path of the updated_at trigger function so it cannot be
   redirected by a malicious schema/name resolution — resolves the security
   linter warning (function_search_path_mutable).

2. Changes
   - ALTER FUNCTION public.set_updated_at() SET search_path = ''

3. Security
   - No privilege changes; hardening only.
*/
ALTER FUNCTION public.set_updated_at() SET search_path = '';
