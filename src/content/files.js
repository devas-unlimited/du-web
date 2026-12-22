import navigation from '../../content/navigation.json'
import restricted from '../../content/restricted.yaml'
import site from '../../content/site.json'

const metas = import.meta.glob(['/content/**/*.md', '/content/**/*.yaml', '!/content/restricted.yaml'], {
  query: '?meta',
  import: 'default',
  eager: true,
})

/** Full documents, code-split. Markdown imports resolve to an HTML string; YAML imports to the block document. */
export const loaders = import.meta.glob(['/content/**/*.md', '/content/**/*.yaml', '!/content/restricted.yaml'], { import: 'default' })

/** File-backed pages. Legal policies stay here even after editorial content moves to Supabase. */
export const fileDocuments = Object.entries(metas).map(([key, meta]) => {
  const file = key.split('?')[0]
  return { ...meta, file, collection: file.split('/')[2], format: file.endsWith('.md') ? 'markdown' : 'blocks', source: 'file' }
})

export const isStaticDocument = (doc) => doc?.layout === 'legal' || doc?.static === true

const restrictedItems = [...restricted.recordings, ...restricted.placeholders].map((item) => ({
  path: item.path,
  title: item.title,
  kind: item.kind,
  sort_order: item.sort_order ?? 0,
  access_note: item.access_note ?? null,
}))

export const fileSite = site
export const fileNavigation = navigation
export const fileRestricted = restrictedItems

export const loadFileDocument = (doc) => loaders[doc.file]()
