import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import TurndownService from 'turndown'
import { stringify } from 'yaml'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
export const CONTENT_DIR = join(ROOT, 'content')

export const LEGACY_DIR = join(ROOT, 'test/legacy')
const legacySite = JSON.parse(readFileSync(join(LEGACY_DIR, 'site.json'), 'utf8'))

export const legacyEntries = legacySite.entries

export const legacyEntry = (id) => {
  const entry = legacySite.entries.find((e) => e.id === id)
  if (!entry) throw new Error(`Legacy entry ${id} not found`)
  return entry
}

export const legacyHtml = (id) => readFileSync(join(LEGACY_DIR, 'content', `${id}.html`), 'utf8')

/** Strip page-builder noise (inline styles, Word spans, empty paragraphs) before conversion. */
export const cleanHtml = (html) =>
  html
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s(style|class|id|data-[\w-]+)="[^"]*"/gi, '')
    .replace(/<\/?span\b[^>]*>/gi, '')
    .replace(/&nbsp;|\u00a0/g, ' ')
    .replace(/<p>\s*<\/p>/gi, '')
    .replace(/(<\/(?:span|small|b|strong|em|i|a|label)>)(<(?:span|small|b|strong|em|a|label)\b)/gi, '$1 $2')

const turndown = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', emDelimiter: '*' })

// Media has no Markdown equivalent; keep it as inline HTML (marked passes it through).
turndown.keep(['iframe', 'video', 'audio'])

turndown.addRule('boldParagraphHeading', {
  filter: (node) =>
    node.nodeName === 'P' &&
    node.childNodes.length === 1 &&
    ['STRONG', 'B'].includes(node.firstChild.nodeName) &&
    node.textContent.trim().length < 120,
  replacement: (_content, node) => `\n\n### ${node.textContent.trim()}\n\n`,
})

turndown.addRule('h6AsSection', {
  filter: ['h5', 'h6'],
  replacement: (_content, node) => `\n\n## ${node.textContent.trim()}\n\n`,
})

export const toMarkdown = (html) =>
  turndown
    .turndown(cleanHtml(html))
    .replace(/\n{3,}/g, '\n\n')
    .trim()

export const writeFileEnsured = (file, data) => {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, data)
  return file
}

export const writeMarkdown = (relativePath, frontmatter, body) =>
  writeFileEnsured(join(CONTENT_DIR, relativePath), `---\n${stringify(frontmatter, { lineWidth: 0 }).trim()}\n---\n\n${body}\n`)

export const excerpt = (markdown, length = 160) => {
  const text = markdown
    .replace(/^#+\s.*$/gm, '')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > length ? `${text.slice(0, text.lastIndexOf(' ', length))}…` : text
}
