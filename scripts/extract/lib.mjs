import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import TurndownService from 'turndown'
import { stringify } from 'yaml'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
export const CONTENT_DIR = join(ROOT, 'content')

const legacySite = JSON.parse(readFileSync(join(ROOT, 'src/data/site.json'), 'utf8'))

export const legacyEntry = (id) => {
  const entry = legacySite.entries.find((e) => e.id === id)
  if (!entry) throw new Error(`Legacy entry ${id} not found`)
  return entry
}

export const legacyHtml = (id) => readFileSync(join(ROOT, 'public/content', `${id}.html`), 'utf8')

/** Strip page-builder noise (inline styles, Word spans, empty paragraphs) before conversion. */
export const cleanHtml = (html) =>
  html
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s(style|class|id|data-[\w-]+)="[^"]*"/gi, '')
    .replace(/<\/?span\b[^>]*>/gi, '')
    .replace(/&nbsp;|\u00a0/g, ' ')
    .replace(/<p>\s*<\/p>/gi, '')

const turndown = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', emDelimiter: '*' })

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

export const writeMarkdown = (relativePath, frontmatter, body) => {
  const file = join(CONTENT_DIR, relativePath)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `---\n${stringify(frontmatter).trim()}\n---\n\n${body}\n`)
  return file
}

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
