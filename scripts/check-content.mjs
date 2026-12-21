// Validates content/ against the block schema and checks that every legacy WordPress URL still resolves.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'

const ROOT = new URL('..', import.meta.url).pathname
const CONTENT = join(ROOT, 'content')
const errors = []
const norm = (p) => {
  let s = decodeURIComponent(p).toLowerCase()
  if (!s.endsWith('/')) s += '/'
  return s
}

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
const files = walk(CONTENT)
const docs = []
for (const file of files) {
  const rel = file.slice(CONTENT.length + 1)
  const src = readFileSync(file, 'utf8')
  if (file.endsWith('.md')) {
    const m = src.match(/^---\n([\s\S]*?)\n---/)
    if (!m) errors.push(`${rel}: missing frontmatter`)
    else docs.push({ rel, ...parse(m[1]) })
  } else if (file.endsWith('.yaml') && !rel.startsWith('restricted') && !rel.startsWith('shop')) {
    const doc = parse(src)
    docs.push({ rel, ...doc })
    const str = (v, where) => v === undefined || typeof v === 'string' || errors.push(`${rel}: ${where} should be text`)
    const list = (v, where) => v === undefined || Array.isArray(v) || errors.push(`${rel}: ${where} should be a list`)
    str(doc.hero?.title, 'hero.title')
    list(doc.hero?.actions, 'hero.actions')
    list(doc.sections, 'sections')
    for (const [i, s] of (doc.sections ?? []).entries()) {
      const at = `sections[${i}]`
      for (const k of ['id', 'eyebrow', 'title', 'subtitle', 'body', 'image', 'video', 'map']) str(s[k], `${at}.${k}`)
      for (const k of ['cards', 'gallery', 'faq', 'facts', 'actions']) list(s[k], `${at}.${k}`)
      for (const [j, c] of (s.cards ?? []).entries()) for (const k of ['title', 'eyebrow', 'body', 'image', 'url', 'cta']) str(c[k], `${at}.cards[${j}].${k}`)
      for (const [j, f] of (s.facts ?? []).entries()) for (const k of ['label', 'value']) str(f[k], `${at}.facts[${j}].${k}`)
      for (const [j, a] of (s.actions ?? []).entries()) if (!a.url || !a.label) errors.push(`${rel}: ${at}.actions[${j}] needs label and url`)
      for (const src of [s.image, ...(s.gallery ?? []), ...(s.cards ?? []).map((c) => c.image)].filter(Boolean))
        if (src.startsWith('/') && !existsSync(join(ROOT, 'public', decodeURIComponent(src)))) errors.push(`${rel}: missing image ${src}`)
    }
  }
}
for (const d of docs) if (!d.path || !d.title) errors.push(`${d.rel}: needs title and path`)

const paths = new Map()
for (const d of docs) {
  const p = norm(d.path)
  if (paths.has(p)) errors.push(`duplicate path ${p}: ${paths.get(p)} and ${d.rel}`)
  paths.set(p, d.rel)
}
const shop = parse(readFileSync(join(CONTENT, 'shop.yaml'), 'utf8'))
paths.set(norm(shop.path), 'shop.yaml')
for (const [i, p] of shop.products.entries()) if (!p.title) errors.push(`shop.yaml: products[${i}] needs a title`)
const restricted = parse(readFileSync(join(CONTENT, 'restricted.yaml'), 'utf8'))
for (const r of [...restricted.recordings, ...restricted.placeholders]) paths.set(norm(r.path), 'restricted.yaml')
for (const p of ['/', '/blog/', '/services/']) paths.set(p, 'app')

const legacy = join(ROOT, 'test/legacy/site.json')
const dropped = new Set(['/temp-gc/', '/testing-page/'])
if (existsSync(legacy)) {
  const missing = JSON.parse(readFileSync(legacy, 'utf8')).entries.map((e) => e.path).filter((p) => !paths.has(norm(p)) && !dropped.has(p))
  for (const p of missing) errors.push(`legacy URL no longer resolves: ${p}`)
}

console.log(`${docs.length} documents, ${paths.size} routes`)
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log('content OK')
