import { marked } from 'marked'
import { parse } from 'yaml'

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/

export const parseMarkdown = (source) => {
  const match = source.match(FRONTMATTER)
  const frontmatter = match ? parse(match[1]) ?? {} : {}
  const body = match ? source.slice(match[0].length) : source
  return { frontmatter, html: marked.parse(body, { async: false }) }
}

/**
 * Compiles content/*.md at build time so the browser bundle ships no Markdown/YAML parser.
 * `file.md?meta` exports only the frontmatter (cheap, imported eagerly for routing);
 * `file.md` exports the rendered HTML as default and is code-split per document.
 */
export default function contentPlugin() {
  return {
    name: 'du-content',
    transform(source, id) {
      const [file, query = ''] = id.split('?')
      if (!file.endsWith('.md')) return null
      const { frontmatter, html } = parseMarkdown(source)
      const code = new URLSearchParams(query).has('meta')
        ? `export default ${JSON.stringify(frontmatter)};\n`
        : `export const frontmatter = ${JSON.stringify(frontmatter)};\nexport default ${JSON.stringify(html)};\n`
      return { code, map: null }
    },
  }
}
