// Writes a real HTML document for every public page after `vite build`.
// Policies come from Markdown. Other pages come from YAML until Supabase has a published row.
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { marked } from 'marked'
import { parse } from 'yaml'

const DIST = 'dist'
const SITE = JSON.parse(readFileSync('content/site.json', 'utf8'))
const shell = readFileSync(join(DIST, 'index.html'), 'utf8')
const origin = SITE.url.replace(/\/$/, '')

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])

const files = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name)
  return statSync(path).isDirectory() ? files(path) : [path]
})

const pages = []
for (const file of files('content')) {
  if (file.endsWith('restricted.yaml') || file.endsWith('shop.yaml') || file.endsWith('.json')) continue
  const source = readFileSync(file, 'utf8')
  if (file.endsWith('.md')) {
    const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
    const meta = match ? parse(match[1]) : {}
    pages.push({ ...meta, html: marked.parse(match ? source.slice(match[0].length) : source, { async: false }), indexable: meta.indexable !== false })
  } else if (file.endsWith('.yaml')) {
    const doc = parse(source)
    const html = (doc.sections ?? []).map((section) => `<section><h2>${escapeHtml(section.title ?? '')}</h2>${section.body ? marked.parse(section.body, { async: false }) : ''}</section>`).join('\n')
    pages.push({ ...doc, html, indexable: doc.indexable !== false })
  }
}

const shop = parse(readFileSync('content/shop.yaml', 'utf8'))
pages.push({
  ...shop,
  html: `<ul>${shop.products.map((product) => `<li>${escapeHtml(product.title)} — ${escapeHtml(product.price?.india ?? '')}</li>`).join('')}</ul>`,
  indexable: true,
})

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
    <script type="application/ld+json">${JSON.stringify(data)}</script>`
  return shell
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace('</head>', `${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root"><article>${page.html || ''}</article></div>`)
}

for (const page of pages) {
  if (!page.path || !page.title) continue
  const target = page.path === '/' ? join(DIST, 'index.html') : join(DIST, page.path.replace(/^\//, ''), 'index.html')
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, render(page))
}

const urls = pages
  .filter((page) => page.path && page.title && page.indexable !== false)
  .map((page) => `  <url><loc>${origin}${encodeURI(page.path)}</loc></url>`)
urls.push(`  <url><loc>${origin}/services/</loc></url>`, `  <url><loc>${origin}/blog/</loc></url>`)
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)

writeFileSync(join(DIST, '_redirects'), '/home-page-new/ / 301\n/category/blog/ /blog/ 301\n')
writeFileSync(
  join(DIST, '404.html'),
  shell
    .replace('</head>', '<meta name="robots" content="noindex">\n<title>Page not found – Devas Unlimited</title>\n</head>')
    .replace('<div id="root"></div>', '<div id="root"><main><h1>Page not found</h1><p>That page is not on this site.</p></main></div>'),
)
console.log(`prerendered ${pages.length} pages`)
