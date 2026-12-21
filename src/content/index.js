import { normalizePath } from '../lib/paths'
import navigation from '../../content/navigation.json'
import site from '../../content/site.json'

const frontmatters = import.meta.glob('/content/**/*.md', { query: '?meta', import: 'default', eager: true })
const bodies = import.meta.glob('/content/**/*.md', { import: 'default' })

/** Every Markdown document under content/, keyed by its public path. */
export const documents = Object.entries(frontmatters).map(([file, frontmatter]) => ({
  ...frontmatter,
  file: file.split('?')[0],
  collection: file.split('/')[2],
}))

const byPath = new Map(documents.filter((doc) => doc.path).map((doc) => [normalizePath(doc.path), doc]))

export const findDocument = (pathname) => byPath.get(normalizePath(pathname))

export const loadDocumentHtml = (doc) => bodies[doc.file]()

export { navigation, site }
