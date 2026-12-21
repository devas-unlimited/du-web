import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { marked } from 'marked'
import { parse } from 'yaml'

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/
const MARKDOWN_KEYS = new Set(['body', 'answer', 'details'])

const renderMarkdown = (source) => marked.parse(source, { async: false })

export const parseMarkdown = (source) => {
  const match = source.match(FRONTMATTER)
  const frontmatter = match ? parse(match[1]) ?? {} : {}
  const body = match ? source.slice(match[0].length) : source
  return { frontmatter, html: renderMarkdown(body) }
}

/** Render every `body` / `answer` field of a YAML document from Markdown to HTML. */
const renderFields = (value) => {
  if (Array.isArray(value)) return value.map(renderFields)
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, MARKDOWN_KEYS.has(k) && typeof v === 'string' ? renderMarkdown(v) : renderFields(v)]),
    )
  return value
}

const META_KEYS = ['title', 'path', 'layout', 'description', 'image', 'category', 'date']

/** Routing/listing metadata of a YAML page (kept small: it is bundled eagerly for every page). */
const yamlMeta = (doc) => {
  const meta = Object.fromEntries(META_KEYS.filter((k) => doc[k] !== undefined).map((k) => [k, doc[k]]))
  if (doc.hero) meta.hero = { ...doc.hero, facts: undefined }
  return meta
}

/**
 * Compiles content at build time so the browser bundle ships no Markdown/YAML parser.
 * `?meta` imports export only metadata (eager, for routing and listings); plain imports
 * export the full document and are code-split per page.
 *   .md   → default: HTML string, `frontmatter`: metadata
 *   .yaml → default: document with Markdown fields rendered to HTML
 */
export default function contentPlugin() {
  return {
    name: 'du-content',
    transform(source, id) {
      const [file, query = ''] = id.split('?')
      const meta = new URLSearchParams(query).has('meta')
      if (file.endsWith('.md')) {
        const { frontmatter, html } = parseMarkdown(source)
        const code = meta
          ? `export default ${JSON.stringify(frontmatter)};\n`
          : `export const frontmatter = ${JSON.stringify(frontmatter)};\nexport default ${JSON.stringify(html)};\n`
        return { code, map: null }
      }
      if (file.endsWith('.yaml') && file.includes('/content/')) {
        const doc = parse(source) ?? {}
        return { code: `export default ${JSON.stringify(meta ? yamlMeta(doc) : renderFields(doc))};\n`, map: null }
      }
      return null
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() })
    },
  }
}

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]))

/** sitemap.xml for every public content page (restricted recordings and placeholders are left out). */
const sitemap = () => {
  const { url } = JSON.parse(readFileSync('content/site.json', 'utf8'))
  const entries = new Map([['/', null], ['/services/', null], ['/blog/', null]])
  for (const file of walk('content')) {
    if (!/\.(md|yaml)$/.test(file) || file.endsWith('restricted.yaml')) continue
    const source = readFileSync(file, 'utf8')
    const meta = file.endsWith('.md') ? parseMarkdown(source).frontmatter : parse(source)
    if (meta?.path) entries.set(meta.path, meta.date ?? null)
  }
  const urls = [...entries]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, date]) => `  <url><loc>${url}${encodeURI(path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}
