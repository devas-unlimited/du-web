import { supabase } from '../lib/supabase'

import { allRows } from '../content/remote'

async function writeRow(table, values) {
  const { id, ...payload } = values
  const query = supabase.from(table)
  const write = id ? query.update(payload).eq('id', id) : query.insert(payload)
  const { data, error } = await write.select('*').single()
  if (error) throw error
  return data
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
  return allRows(() => supabase.from('documents').select('id,title,path,doc_type,status').order('updated_at', { ascending: false }).order('id'))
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

export async function saveDocument(values, userId) {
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

export async function loadNavigation() {
  const { data, error } = await supabase.from('navigation').select('*').eq('id', 1).maybeSingle()
  if (error) throw error
  return data
}

export async function saveNavigation(items, cta, userId) {
  const first = await supabase.from('navigation').upsert({ id: 1, items, cta, updated_by: userId ?? null }).select('*').single()
  if (first.error) throw first.error
  return first.data
}

export async function listMedia() {
  const { data, error } = await supabase.from('media_assets').select('*').order('path').limit(500)
  if (error) throw error
  return data ?? []
}

export async function saveMedia(values, userId) {
  const payload = { ...values, updated_by: userId ?? null }
  const first = await supabase.from('media_assets').upsert(payload, { onConflict: 'path' }).select('*').single()
  if (first.error) throw first.error
  return first.data
}

export async function listActivity() {
  const { data, error } = await supabase.from('staff_activity').select('*').order('created_at', { ascending: false }).limit(40)
  if (error) throw error
  return data ?? []
}
