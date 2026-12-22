import { supabase } from '../lib/supabase'

const OPTIONAL = [
  'body_source',
  'sections_source',
  'seo_title',
  'seo_description',
  'canonical_url',
  'og_image',
  'indexable',
  'content_schema_version',
  'publish_at',
  'unpublish_at',
  'updated_by',
  'created_by',
  'price_label_inr',
  'price_label_usd',
]

function missingColumn(error) {
  return Boolean(error && /column|schema cache/i.test(error.message))
}

function withoutOptional(values) {
  const next = { ...values }
  for (const key of OPTIONAL) delete next[key]
  return next
}

async function writeRow(table, values) {
  const persist = async (payload) => {
    if (payload.id) {
      const { id, ...rest } = payload
      return supabase.from(table).update(rest).eq('id', id).select('*').single()
    }
    return supabase.from(table).insert(payload).select('*').single()
  }
  let result = await persist(values)
  if (missingColumn(result.error)) result = await persist(withoutOptional(values))
  if (result.error) throw result.error
  return result.data
}

export async function staffSession() {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  const user = data.session?.user ?? null
  if (!user) return { user: null, role: null }
  const role = await supabase.from('staff_roles').select('role').eq('user_id', user.id).maybeSingle()
  if (role.error) throw role.error
  return { user, role: role.data?.role ?? null }
}

export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return staffSession()
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function listDocuments() {
  const { data, error } = await supabase.from('documents').select('*').order('updated_at', { ascending: false }).limit(500)
  if (error) throw error
  return data ?? []
}

export async function listRevisions(documentId) {
  const { data, error } = await supabase
    .from('document_revisions')
    .select('id,revision,created_at,created_by,data')
    .eq('document_id', documentId)
    .order('revision', { ascending: false })
    .limit(30)
  if (error) throw error
  return data ?? []
}

async function snapshot(documentId, userId) {
  const current = await supabase.from('documents').select('*').eq('id', documentId).maybeSingle()
  if (current.error || !current.data) return
  const latest = await supabase
    .from('document_revisions')
    .select('revision')
    .eq('document_id', documentId)
    .order('revision', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (latest.error) return
  await supabase.from('document_revisions').insert({
    document_id: documentId,
    revision: (latest.data?.revision ?? 0) + 1,
    data: current.data,
    created_by: userId ?? null,
  })
}

export async function saveDocument(values, userId) {
  if (values.id) await snapshot(values.id, userId)
  const saved = await writeRow('documents', { ...values, updated_by: userId ?? null, content_schema_version: values.content_schema_version ?? 1 })
  await supabase.from('staff_activity').insert({
    actor_id: userId ?? null,
    action: values.id ? 'update' : 'insert',
    entity: 'documents',
    entity_id: String(saved.id),
  })
  return saved
}

export async function restoreRevision(documentId, revision, userId) {
  const { data, error } = await supabase.from('document_revisions').select('data').eq('document_id', documentId).eq('revision', revision).single()
  if (error) throw error
  const source = data.data ?? {}
  const next = { ...source, id: documentId }
  delete next.created_at
  delete next.updated_at
  return saveDocument(next, userId)
}

export async function listProducts() {
  const { data, error } = await supabase.from('products').select('*').order('sort_order').limit(500)
  if (error) throw error
  return data ?? []
}

export async function saveProduct(values, userId) {
  return writeRow('products', { ...values, updated_by: userId ?? null })
}

export async function loadNavigation() {
  const { data, error } = await supabase.from('navigation').select('*').eq('id', 1).maybeSingle()
  if (error) throw error
  return data
}

export async function saveNavigation(items, cta, userId) {
  const first = await supabase.from('navigation').upsert({ id: 1, items, cta, updated_by: userId ?? null }).select('*').single()
  if (!missingColumn(first.error)) {
    if (first.error) throw first.error
    return first.data
  }
  const second = await supabase.from('navigation').upsert({ id: 1, items, cta }).select('*').single()
  if (second.error) throw second.error
  return second.data
}

export async function listMedia() {
  const { data, error } = await supabase.from('media_assets').select('*').order('path').limit(500)
  if (error) throw error
  return data ?? []
}

export async function saveMedia(values, userId) {
  const payload = { ...values, updated_by: userId ?? null }
  const first = await supabase.from('media_assets').upsert(payload, { onConflict: 'path' }).select('*').single()
  if (!missingColumn(first.error)) {
    if (first.error) throw first.error
    return first.data
  }
  const second = await supabase.from('media_assets').upsert(withoutOptional(payload), { onConflict: 'path' }).select('*').single()
  if (second.error) throw second.error
  return second.data
}

export async function listActivity() {
  const { data, error } = await supabase.from('staff_activity').select('*').order('created_at', { ascending: false }).limit(40)
  if (error) throw error
  return data ?? []
}
