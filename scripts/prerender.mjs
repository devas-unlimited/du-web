import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'

const DIST = 'dist'
const shell = readFileSync(join(DIST, 'index.html'), 'utf8')
const env = loadEnv('production', process.cwd())
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = env
writeFileSync(join(DIST, '_redirects'), '/* /index.html 200\n')
writeFileSync(join(DIST, '404.html'), shell.replace('</head>', '<meta name="robots" content="noindex"></head>'))

function skip(reason) {
  console.warn(`${reason} Built SPA only; rerun after database setup for prerendering and sitemap.`)
  process.exit(process.env.REQUIRE_PRERENDER === '1' ? 1 : 0)
}
if (!url || !key) skip('Supabase is not configured.')
const db = createClient(url, key, { auth: { persistSession: false } })
const { data: SITE, error } = await db.from('site_settings').select('url,name,tagline,logo').eq('id', 1).maybeSingle()
if (error) throw new Error(error.message)
if (!SITE) skip('No site settings in Supabase.')
const origin = SITE.url.replace(/\/$/, '')

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])

const pages = []
for (;;) {
  const { data, error } = await db.from('documents')
    .select('path,title,description,image,date,layout,body_html,hero,sections,seo_title,seo_description,canonical_url,og_image,indexable')
    .eq('status', 'published').order('path').range(pages.length, pages.length + 99)
  if (error) throw new Error(error.message)
  pages.push(...data)
  if (data.length < 100) break
}
if (!pages.length) skip('No published pages.')

const render = (page) => {
  const title = `${page.seo_title || page.title} – ${SITE.name}`
  const description = page.seo_description || page.description || SITE.tagline
  const path = page.path || '/'
  const canonical = page.canonical_url || `${origin}${path}`
  const image = page.og_image || page.image || SITE.logo
  const imageUrl = /^https?:/i.test(image) ? image : `${origin}${image}`
  const robots = page.indexable === false ? 'noindex, nofollow' : 'index, follow'
  const data = {
    '@context': 'https://schema.org',
    '@type': page.layout === 'post' ? 'Article' : 'WebPage',
    headline: page.title,
    description,
    image: imageUrl,
    mainEntityOfPage: canonical,
  }
  if (page.date) data.datePublished = page.date
  const body = page.body_html || (page.sections ?? []).map((section) =>
    `<section><h2>${escapeHtml(section.title)}</h2>${section.body ?? ''}</section>`).join('')
  const head = `
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="robots" content="${robots}">
    <link rel="canonical" href="${escapeHtml(canonical)}">
    <meta property="og:title" content="${escapeHtml(title)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:url" content="${escapeHtml(canonical)}">
    <meta property="og:image" content="${escapeHtml(imageUrl)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:image" content="${escapeHtml(imageUrl)}">
    <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`
  return shell
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta (?:name="(?:description|twitter:image|twitter:card)"|property="og:image")[^>]*>/g, '')
    .replace('</head>', () => `${head}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root"><article><h1>${escapeHtml(page.hero?.title || page.title)}</h1>${body}</article></div>`)
}

for (const page of pages) {
  if (!page.path || !page.title) continue
  if (!/^\/(?:[^/\\?#]+\/)*$/.test(page.path) || page.path.split('/').some((part) => part === '.' || part === '..')) {
    throw new Error(`Invalid document path: ${page.path}`)
  }
  const target = page.path === '/' ? join(DIST, 'index.html') : join(DIST, page.path.replace(/^\//, ''), 'index.html')
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, render(page))
}

const urls = pages
  .filter((page) => page.path && page.title && page.indexable !== false)
  .map((page) => `  <url><loc>${escapeHtml(origin + encodeURI(page.path))}</loc></url>`)
urls.push(`  <url><loc>${origin}/services/</loc></url>`)
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)

console.log(`prerendered ${pages.length} published pages`)
