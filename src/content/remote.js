import { publicDb as supabase } from '../lib/supabase'

const INDEX_COLUMNS =
  'path,slug,doc_type,layout,status,title,description,image,category,date,hero,updated_at,seo_title,seo_description,canonical_url,og_image,indexable'

const bodyCache = new Map()

/** Routing/listing metadata for one published document (bodies are fetched per route). */
export function toMeta(row) {
  return {
    path: row.path,
    slug: row.slug,
    title: row.title,
    layout: row.layout,
    docType: row.doc_type,
    description: row.description,
    image: row.image,
    category: row.category,
    date: row.date ? String(row.date).slice(0, 10) : null,
    hero: row.hero ?? null,
    updated_at: row.updated_at,
    seoTitle: row.seo_title || row.title,
    seoDescription: row.seo_description || row.description,
    canonicalUrl: row.canonical_url || null,
    ogImage: row.og_image || row.image || null,
    indexable: row.indexable !== false,
  }
}

const must = ({ data, error }) => {
  if (error) throw error
  return data
}

/** Version of the published content; bumped by database triggers on every content change. */
export async function publishedVersion() {
  const { data, error } = await supabase.from('content_state').select('version').eq('id', 1).maybeSingle()
  if (error || data?.version == null) return { version: null, known: false }
  return { version: `state:${data.version}`, known: true }
}

export async function fetchCatalogue() {
  const [site, navigation, documents, restricted, redirects] = await Promise.all([
    supabase.from('site_settings').select('*').eq('id', 1).maybeSingle().then(must),
    supabase.from('navigation').select('items,cta').eq('id', 1).maybeSingle().then(must),
    allRows(() => supabase.from('documents').select(INDEX_COLUMNS).eq('status', 'published').order('path')),
    allRows(() => supabase.from('restricted_items').select('path,title,kind,sort_order,access_note').order('path')),
    allRows(() => supabase.from('redirects').select('from_path,to_path').order('from_path')),
  ])
  if (!site) throw new Error('Site settings are missing in the database.')
  return {
    site,
    navigation: { items: navigation?.items ?? [], cta: navigation?.cta ?? null },
    documents: documents.map(toMeta),
    restricted: restricted ?? [],
    redirects: redirects ?? [],
  }
}

export async function allRows(query) {
  const rows = []
  const size = 500
  for (;;) {
    const page = must(await query().range(rows.length, rows.length + size - 1))
    rows.push(...page)
    if (page.length < size) return rows
  }
}

/** Full body of a document: rendered HTML for posts/policies, hero + sections for block pages. */
export async function fetchDocumentBody(doc) {
  const cached = bodyCache.get(doc.path)
  if (cached && cached.updated_at === doc.updated_at) return cached.data
  const row = must(await supabase.from('documents').select('doc_type,title,path,layout,description,image,hero,sections,body_html,updated_at').eq('path', doc.path).maybeSingle())
  if (!row) throw new Error(`No published document at ${doc.path}`)
  const data =
    row.doc_type === 'post' || row.doc_type === 'legal'
      ? row.body_html ?? ''
      : { title: row.title, path: row.path, layout: row.layout, description: row.description, image: row.image, hero: row.hero, sections: row.sections ?? [] }
  bodyCache.set(doc.path, { updated_at: row.updated_at, data })
  return data
}
