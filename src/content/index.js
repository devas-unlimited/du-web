import { normalizePath } from '../lib/paths'
import navigation from '../../content/navigation.json'
import restricted from '../../content/restricted.yaml'
import site from '../../content/site.json'

const metas = import.meta.glob(['/content/**/*.md', '/content/**/*.yaml', '!/content/restricted.yaml'], {
  query: '?meta',
  import: 'default',
  eager: true,
})
const loaders = import.meta.glob(['/content/**/*.md', '/content/**/*.yaml', '!/content/restricted.yaml'], { import: 'default' })

/** Every page/post under content/ with its metadata; `collection` is the folder (pages, posts, services). */
export const documents = Object.entries(metas).map(([key, meta]) => {
  const file = key.split('?')[0]
  return { ...meta, file, collection: file.split('/')[2], format: file.endsWith('.md') ? 'markdown' : 'blocks' }
})

const byPath = new Map(documents.filter((doc) => doc.path).map((doc) => [normalizePath(doc.path), doc]))

const restrictedByPath = new Map(
  [...restricted.recordings, ...restricted.placeholders].map((item) => [normalizePath(item.path), item]),
)

export const findDocument = (pathname) => byPath.get(normalizePath(pathname))
export const findRestricted = (pathname) => restrictedByPath.get(normalizePath(pathname))

/** Markdown documents resolve to an HTML string, YAML documents to the full block document. */
export const loadDocument = (doc) => loaders[doc.file]()

export const posts = documents.filter((d) => d.collection === 'posts').sort((a, b) => b.date.localeCompare(a.date))
export const services = documents.filter((d) => d.collection === 'services')

export { navigation, site }
