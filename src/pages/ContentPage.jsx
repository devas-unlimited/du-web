import { useCallback, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import HtmlContent from '../components/HtmlContent'
import site, { findEntry, formatDate } from '../lib/site'
import NotFound from './NotFound'
import Placeholder from './Placeholder'

export default function ContentPage() {
  const { pathname, hash } = useLocation()
  const entry = findEntry(pathname)

  useEffect(() => {
    document.title = entry && entry.id !== site.homeId ? `${entry.title} – ${site.name}` : `${site.name} – ${site.tagline}`
  }, [entry])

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
