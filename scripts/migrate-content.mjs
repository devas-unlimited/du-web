// One-off migration: load content/ files into Supabase using the service-role key.
// Rendering mirrors vite-plugin-content.js so the HTML stored in the DB is identical
// to what the site served from files. Run: node scripts/migrate-content.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { marked } from 'marked'
import { parse } from 'yaml'

const url = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set')
  process.exit(1)
}

const supabase = createClient(url, key, { auth: { persistSession: false } })

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/
const MARKDOWN_KEYS = new Set(['body', 'answer', 'details'])
const slugOf = (path) => path.split('/').filter(Boolean).at(-1) ?? ''

const renderMarkdown = (source) => marked.parse(source, { async: false })

const renderFields = (value) => {
  if (Array.isArray(value)) return value.map(renderFields)
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, MARKDOWN_KEYS.has(k) && typeof v === 'string' ? renderMarkdown(v) : renderFields(v)]),
    )
  return value
}

const parseMarkdown = (source) => {
  const match = source.match(FRONTMATTER)
  const frontmatter = match ? parse(match[1]) ?? {} : {}
  const body = match ? source.slice(match[0].length) : source
  return { frontmatter, html: renderMarkdown(body) }
}

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })

async function upsert(table, rows, conflict) {
  if (!rows.length) return
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await supabase.from(table).upsert(rows.slice(i, i + 200), { onConflict: conflict })
    if (error) throw new Error(`${table}: ${error.message}`)
  }
  console.log(`${table}: ${rows.length} rows`)
}

const docs = []
for (const file of walk('content')) {
  if (!/\.(md|yaml)$/.test(file) || file.includes('restricted')) continue
  const src = readFileSync(file, 'utf8')
  const rel = file.replaceAll('\\', '/')

  if (file.endsWith('.md')) {
    const { frontmatter, html } = parseMarkdown(src)
    if (frontmatter.layout === 'legal' || frontmatter.static === true) continue
    const body = src.match(FRONTMATTER) ? src.slice(src.match(FRONTMATTER)[0].length) : src
    docs.push({ frontmatter, html, source: body, file: rel })
    continue
  }
  const doc = parse(src) ?? {}
  if (doc.layout === 'legal' || doc.static === true) continue
  if (rel.endsWith('shop.yaml')) {
    const { data: shopRow } = await supabase.from('documents').upsert(
      {
        path: doc.path,
        slug: slugOf(doc.path),
        doc_type: 'shop',
        layout: 'shop',
        status: 'published',
        title: doc.title,
        description: doc.description,
        published_at: new Date().toISOString(),
        hero: doc.hero ?? null,
        seo_title: doc.title,
        seo_description: doc.description ?? null,
        og_image: doc.image ?? null,
        indexable: true,
        content_schema_version: 1,
      },
      { onConflict: 'path' },
    ).select('id').maybeSingle()
    if (!shopRow) throw new Error('failed to upsert shop document')
    const { error: categoryError } = await supabase.from('product_categories').upsert(
      doc.categories.map((c, i) => ({ label: c.label, description: c.description, sort_order: i })),
      { onConflict: 'label' },
    ).select()
    if (categoryError) throw new Error(`product_categories: ${categoryError.message}`)
    const products = doc.products.map((p, i) => ({
      key: p.id,
      title: p.title,
      category: p.category ?? null,
      duration: p.duration ?? null,
      format: p.format ?? null,
      summary: p.summary ?? null,
      details: p.details ? renderMarkdown(p.details) : null,
      price_inr: p.price?.india ? Number(String(p.price.india).replace(/[^\d]/g, '')) : null,
      price_usd: p.price?.international ? Number(String(p.price.international).replace(/[^\d]/g, '')) : null,
      price_label_inr: p.price?.india ?? null,
      price_label_usd: p.price?.international ?? null,
      sort_order: i,
      status: 'published',
    }))
    await upsert('products', products, 'key')
    docs.push({ shop: true, shopId: shopRow.id, file: rel })
    continue
  }
  docs.push({ doc, file: rel })
}

const siteUrl = JSON.parse(readFileSync('content/site.json', 'utf8')).url?.replace(/\/$/, '') ?? ''
const docRows = docs.filter((d) => d.doc || d.frontmatter).map(({ doc, frontmatter, html, source, file }) => {
  const meta = doc ?? frontmatter
  const collection = file.split('/')[1]
  const isPost = collection === 'posts'
  const docType = isPost ? 'post' : collection === 'services' ? 'service' : meta.layout === 'legal' ? 'legal' : 'page'
  return {
    path: meta.path,
    slug: slugOf(meta.path),
    doc_type: docType,
    layout: meta.layout,
    status: 'published',
    title: meta.title,
    description: meta.description ?? null,
    image: meta.image ?? null,
    category: meta.category ?? null,
    date: meta.date ?? null,
    hero: doc?.hero ? renderFields(doc.hero) : null,
    sections: doc?.sections ? renderFields(doc.sections) : null,
    sections_source: doc?.sections ?? null,
    body_html: html ?? null,
    body_source: source ?? null,
    seo_title: meta.title,
    seo_description: meta.description ?? null,
    canonical_url: meta.path ? `${siteUrl}${meta.path}` : null,
    og_image: meta.image ?? null,
    indexable: true,
    content_schema_version: 1,
    published_at: new Date().toISOString(),
  }
})

await upsert('documents', docRows, 'path')
console.log(`documents: ${docRows.length + 1} (incl. shop)`)

// restricted recordings + placeholders (video_url not present in source files; null)
const restricted = parse(readFileSync('content/restricted.yaml', 'utf8'))
const restrictedRows = [...restricted.recordings, ...restricted.placeholders].map((item, i) => ({
  path: item.path,
  title: item.title,
  kind: item.kind,
  video_url: null,
  sort_order: i,
}))
await upsert('restricted_items', restrictedRows, 'path')

// site settings + navigation
const site = JSON.parse(readFileSync('content/site.json', 'utf8'))
await upsert(
  'site_settings',
  [
    {
      id: 1,
      name: site.name,
      tagline: site.tagline ?? null,
      motto: site.motto ?? null,
      description: site.description ?? null,
      url: site.url,
      logo: site.logo ?? null,
      contact: site.contact ?? {},
      social: site.social ?? [],
      footer: site.footer ?? {},
    },
  ],
  'id',
)

const nav = JSON.parse(readFileSync('content/navigation.json', 'utf8'))
await upsert('navigation', [{ id: 1, items: nav.items, cta: nav.cta }], 'id')

// service categories from the navigation menu
const cats = new Set()
for (const item of nav.items) for (const g of item.groups ?? []) cats.add(g.label)
if (cats.size) {
  await upsert(
    'categories',
    [...cats].map((label) => ({ slug: label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), label, kind: 'service' })),
    'slug',
  )
  console.log(`categories: ${cats.size}`)
}

console.log('migration complete')
