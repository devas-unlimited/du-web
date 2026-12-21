import { existsSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { CONTENT_DIR, excerpt, legacyEntries, legacyHtml, toMarkdown, writeMarkdown } from './lib.mjs'

export default function extractPosts() {
  const dir = join(CONTENT_DIR, 'posts')
  if (existsSync(dir)) for (const f of readdirSync(dir)) rmSync(join(dir, f))
  return legacyEntries
    .filter((e) => e.type === 'post')
    .map((entry) => {
      const slug = entry.path.split('/').filter(Boolean).at(-1)
      let body = toMarkdown(legacyHtml(entry.id))
      const escapedTitle = entry.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      // The cover image is shown above the article; drop its duplicate near the top of the body.
      if (entry.thumb) {
        const src = entry.thumb.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/-\d+x\d+(?=\\\.)/, '')
        const blocks = body.split(/\n{2,}/)
        const i = blocks.slice(0, 4).findIndex((b) => new RegExp(`^!\\[[^\\]]*\\]\\(${src}`).test(b.trim()))
        if (i !== -1) body = [...blocks.slice(0, i), ...blocks.slice(i + 1)].join('\n\n')
      }
      body = body.replace(new RegExp(`^#{1,3} \\**${escapedTitle}\\**\\s*\\n+`, 'i'), '')
      // The page renders the title as its only <h1>.
      body = body.replace(/^# /gm, '## ')
      return writeMarkdown(`posts/${slug}.md`, {
        title: entry.title,
        path: entry.path,
        layout: 'post',
        date: entry.date,
        ...(entry.thumb && { image: entry.thumb }),
        description: excerpt(body),
      }, body)
    })
}
