import { useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import HtmlContent from '../components/HtmlContent'
import { findDocument } from '../content'
import { findLegacyEntry, formatDate } from '../lib/site'
import useDocumentTitle from '../lib/useDocumentTitle'
import MarkdownPage from './MarkdownPage'
import NotFound from './NotFound'
import Placeholder from './Placeholder'
import './blog.css'

/** Migrated content (content/*.md) wins; everything else falls back to the legacy HTML export. */
export default function ContentPage() {
  const { pathname } = useLocation()
  const doc = findDocument(pathname)
  if (doc) return <MarkdownPage key={doc.file} doc={doc} />
  return <LegacyPage />
}

function LegacyPage() {
  const { pathname, hash } = useLocation()
  const entry = findLegacyEntry(pathname)
  useDocumentTitle(entry && entry.path !== '/' ? entry.title : undefined, entry?.excerpt)

  const scrollToHash = useCallback(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  }, [hash])

  if (!entry) return <NotFound />
  if (entry.placeholder) return <Placeholder title={entry.title} />

  return (
    <article className={`du-entry du-entry-${entry.type}`}>
      {entry.type === 'post' && (
        <header className="du-post-header">
          <time dateTime={entry.date}>{formatDate(entry.date)}</time>
          <h1>{entry.title}</h1>
          {entry.thumb && <img src={entry.thumb} alt="" className="du-post-thumb" />}
        </header>
      )}
      <HtmlContent key={entry.id} name={String(entry.id)} className="du-entry-content" onReady={scrollToHash} />
    </article>
  )
}
