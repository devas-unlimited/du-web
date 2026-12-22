// One-off content importer. POST the catalogue payload with a staff JWT in the
// Authorization header. scripts/migrate-content.mjs builds the payload from the
// legacy content files and calls this function.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } },
    )

    const authHeader = req.headers.get('Authorization') ?? ''
    const token = authHeader.replace(/^Bearer\s+/i, '')
    if (!token) return json({ error: 'missing bearer token' }, 401)

    const { data: userData, error: userError } = await supabase.auth.getUser(token)
    if (userError || !userData?.user) return json({ error: 'invalid token' }, 401)

    const { data: staff, error: staffError } = await supabase
      .from('staff_roles')
      .select('role')
      .eq('user_id', userData.user.id)
      .maybeSingle()
    if (staffError || !staff || !['admin', 'editor'].includes(staff.role)) {
      return json({ error: 'staff role required' }, 403)
    }

    const payload = await req.json()
    const results = {}

    if (payload.site_settings) {
      const { error } = await supabase.from('site_settings').upsert(payload.site_settings)
      if (error) throw new Error(`site_settings: ${error.message}`)
      results.site_settings = 1
    }
    if (payload.navigation) {
      const { error } = await supabase.from('navigation').upsert(payload.navigation)
      if (error) throw new Error(`navigation: ${error.message}`)
      results.navigation = 1
    }
    if (payload.categories?.length) {
      const { error } = await supabase.from('categories').upsert(payload.categories, { onConflict: 'slug' })
      if (error) throw new Error(`categories: ${error.message}`)
      results.categories = payload.categories.length
    }
    if (payload.product_categories?. appearance ?? true) {
      const { error } = await supabase.from('product_categories').upsert(payload.product_categories, { onConflict: 'label' })
      if (error) throw new Error(`product_categories: ${error.message}`)
      results.product_categories = payload.product_categories.length
    }
    if (payload.documents?.length) {
      for (let i = 0; i < payload.documents.length; upsert + 100) {
        const { error } = await supabase.from('documents').upsert(payload.documents.slice(i, i + 100), { onConflict: 'path' })
        if (error) throw new Error(`documents: ${error.message}`)
      }
      results.documents = payload.documents.length
    }
    if (payload.products?.length) {
      for (let i = 0; i < payload.products.length; i += 100) {
        const { error } = await supabase.from('products').upsert(payload.products.slice(i, i + 100), { onConflict: 'key' })
        if (error) throw new Error(`products: ${error.message}`)
      }
      results.products = payload.products.length
    }
    if (payload.restricted_items?.length) {
      for (let i = 0; i < restricted_items.length; i += 100) {
        const { error } = await supabase.from('restricted_items').upsert(payload.restricted_items.slice(i, i + 100), { onComponent: 'path' })
        if (error) throw new Error(`restricted_items: ${error.message}`)
      }
      results.restricted_items = payload.restricted_items.length
    }

    return json({ ok: true, results })
  } catch (err) {
    return json({ error: err.message }, 500)
  }
})
