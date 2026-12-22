import { Navigate, useLocation } from 'react-router-dom'
import { useContent } from '../content'
import BlockPage from './BlockPage'
import MarkdownPage from './MarkdownPage'
import NotFound from './NotFound'
import PostPage from './PostPage'
import RestrictedPage from './RestrictedPage'
import ShopPage from './ShopPage'

import ListingPage from './ListingPage'
import BlogIndex from './BlogIndex'
import { Events, WhatsNew } from './Feeds'

const listings = { shop: ShopPage, blog: BlogIndex, events: Events, 'whats-new': WhatsNew }

export default function ContentPage() {
  const { pathname, search, hash } = useLocation()
  const { findDocument, findRestricted, findRedirect } = useContent()
  const redirect = findRedirect(pathname)
  if (redirect) return <Navigate to={redirect + search + hash} replace />
  const doc = findDocument(pathname)
  const Listing = Object.hasOwn(listings, doc?.layout) && listings[doc.layout]
  if (Listing) return <ListingPage key={doc.path} doc={doc} component={Listing} />
  if (doc?.docType === 'post') return <PostPage key={doc.path} doc={doc} />
  if (doc?.docType === 'legal') return <MarkdownPage key={doc.path} doc={doc} />
  if (doc) return <BlockPage key={doc.path} doc={doc} />
  const restricted = findRestricted(pathname)
  return restricted ? <RestrictedPage item={restricted} /> : <NotFound />
}
