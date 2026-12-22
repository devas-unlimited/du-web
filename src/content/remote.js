import { normalizePath } from '../lib/paths'
import { supabase } from '../lib/supabase'

const INDEX_EXTENDED =
  'path,slug,doc_type,layout,status,title,description,image,category,date,hero,updated_at,seo_title,seo_description,canonical_url,og_image,indexable'
const INDEX_BASE = 'path,slug,doc_type,layout,status,title,description,image,category,date,hero,updated_at'

const bodyCache = new Map()

export function toMeta(row) {
  const date = row.date ? String(row.date).slice(0, 10) : null
  return {
    path: row.path,
    slug: row.slug,
    title: row.title,
    layout: row.layout,
    description: row.seo_description || row.description,
    image: row.og_image || row.image,
    category: row.category,
    date,
    docType: row.doc_type,
    collection: row.doc_type === 'post' ? 'posts' : row.doc_type === 'service' ? 'services' : 'pages',
    format: row.doc_type === 'post' || row.doc_type === 'legal' ? 'markdown' : 'blocks',
    hero: row.hero ?? null,
    updated_at: row.updated_at,
    seoTitle: row.seo_title || row.title,
    seoDescription: row.seo_description || row.description,
    canonicalUrl: row.canonical_url || null,
    ogImage: row.og_image || row.image || null,
    indexable: row.indexable !== false,
    file: null,
    source: 'database',
  }
}

export function priceLabel(label, amount, currency) {
  if (label) return label
  if (amount == null || amount === '') return undefined
  const value = Number(amount)
  if (!Number.isFinite(value)) return undefined
  return currency === 'INR' ? `₹${value.toLocaleString('en-IN')}` : `$${value}`
}

export function toProduct(row) {
  return {
    id: row.key,
    title: row.title,
    category: row.category,
    duration: row.duration,
    format: row.format,
    summary: row.summary,
    details: row.details,
    price: {
      india: priceLabel(row.price_label_inr, row.price_inr, 'INR'),
      international: priceLabel(row.price_label_usd, row.price_usd, 'USD'),
    },
  }
}

function shapeRow(row, extras = {}) {
  if (row.doc_type === 'post' || row.doc_type === 'legal') return row.body_html ?? ''
  if (row.doc_type === 'shop') {
    return {
      title: row.title,
      path: row.path,
      layout: 'shop',
      description: row.description,
      hero: row.hero,
      categories: extras.categories ?? [],
      products: (extras.products ?? []).map(toProduct),
    }
  }
  return {
    title: row.title,
    path: row.path,
    layout: row.layout,
    description: row.description,
    image: row.image,
    hero: row.hero,
    sections: row.sections ?? [],
  }
}

async function selectPublishedIndex() {
  const extended = await supabase.from('documents').select(INDEX_EXTENDED).eq('status', 'published').limit(2000)
  if (!extended.error) return extended.data ?? []
  const base = await supabase.from('documents').select(INDEX_BASE).eq('status', 'published').limit(2000)
  if (base.error) throw base.error
  return base.data ?? []
}

/** Newest published edit. One row, so the catalogue is not downloaded just to see whether cache is current. */
export async function publishedVersion() {
  const state = await supabase.from('content_state').select('version').eq('id', 1).maybeSingle()
  if (!state.error && state.data?.version != null) return { version: `state:${state.data.version}`, known: true }
  const latest = await supabase.from('documents').select('updated_at').order('updated_at', { ascending: false }).limit(1).maybeSingle()
  if (latest.error) return { version: null, known: false }
  return { version: `doc:${latest.data?.updated_at ?? 'empty'}`, known: true }
}

export async function fetchCatalogue() {
  const [siteRes, navRes, docs, restrictedRes, redirectRes] = await Promise.all([
    supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
    supabase.from('navigation').select('items,cta').eq('id', 1).maybeSingle(),
    selectPublishedIndex(),
    supabase.from('restricted_items').select('path,title,kind,sort_order,access_note').limit(1000),
    supabase.from('redirects').select('from_path,to_path').limit(1000),
  ])
  if (siteRes.error) throw siteRes.error
  if (navRes.error) throw navRes.error
  if (restrictedRes.error) throw restrictedRes.error
  if (redirectRes.error) throw redirectRes.error
  return {
    site: siteRes.data,
    navigation: navRes.data ? { items: navRes.data.items ?? [], cta: navRes.data.cta ?? null } : null,
    documents: docs.map(toMeta),
    restricted: restrictedRes.data ?? [],
    redirects: redirectRes.data ?? [],
  }
}

export async function fetchDatabaseDocument(doc) {
  const cached = bodyCache.get(doc.path)
  if (cached && cached.updated_at === doc.updated_at) return cached.data
  const { data, error } = await supabase.from('documents').select('*').eq('path', doc.path).maybeSingle()
  if (error) throw error
  if (!data) throw new Error(`No published document at ${doc.path}`)
  let extras = {}
  if (data.doc_type === 'shop') {
    const [categories, products] = await Promise.all([
      supabase.from('product_categories').select('label,description,sort_order').order('sort_order'),
      supabase.from('products').select('*').eq('status', 'published').order('sort_order'),
    ])
    if (categories.error) throw categories.error
    if (products.error) throw products.error
    extras = { categories: categories.data ?? [], products: products.data ?? [] }
  }
  const shaped = shapeRow(data, extras)
  bodyCache.set(doc.path, { updated_at: data.updated_at, data: shaped })
  return shaped
}

export function mergeDocuments(fileDocuments, remoteDocuments, isStatic) {
  const remote = new Map((remoteDocuments ?? []).map((doc) => [normalizePath(doc.path), doc]))
  const seen = new Set()
  const merged = fileDocuments.map((doc) => {
    const key = normalizePath(doc.path)
    seen.add(key)
    if (isStatic(doc)) return doc
    const row = remote.get(key)
    return row ? { ...row, file: doc.file } : doc
  })
  for (const row of remote.values()) {
    if (!seen.has(normalizePath(row.path)) && !isStatic(row)) merged.push(row)
  }
  return merged
}
