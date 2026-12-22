import { Navigate, useLocation } from 'react-router-dom'
import { useContent } from '../content'
import { normalizePath } from '../lib/paths'
import BlockPage from './BlockPage'
import MarkdownPage from './MarkdownPage'
import NotFound from './NotFound'
import PostPage from './PostPage'
import RestrictedPage from './RestrictedPage'
import ShopPage from './ShopPage'

const slugOf = (path) => normalizePath(path).split('/').filter(Boolean).at(-1) ?? ''

/** WordPress resolved unknown URLs by slug (exact, then unique prefix match); old links rely on it. */
const guessDocument = (documents, pathname) => {
  const slug = slugOf(pathname)
  if (!slug) return undefined
  const exact = documents.filter((d) => slugOf(d.path) === slug)
  if (exact.length === 1) return exact[0]
  const prefixed = documents.filter((d) => slugOf(d.path).startsWith(slug))
  return prefixed.length === 1 ? prefixed[0] : undefined
}

/** Resolves a URL to its content document (content/**) and picks the template. */
export default function ContentPage() {
  const { pathname, hash } = useLocation()
  const { documents, findDocument, findRestricted, findRedirect } = useContent()
  const redirect = findRedirect(pathname)
  if (redirect) return <Navigate to={redirect + hash} replace />
  const doc = findDocument(pathname)
  if (doc?.layout === 'shop') return <ShopPage key={doc.path} doc={doc} />
  if (doc?.format === 'blocks') return <BlockPage key={doc.path} doc={doc} />
  if (doc?.layout === 'post' || doc?.docType === 'post') return <PostPage key={doc.path} doc={doc} />
  if (doc) return <MarkdownPage key={doc.path} doc={doc} />
  const restricted = findRestricted(pathname)
  if (restricted) return <RestrictedPage item={restricted} />
  const guess = guessDocument(documents, pathname)
  if (guess) return <Navigate to={guess.path + hash} replace />
  return <NotFound />
}
