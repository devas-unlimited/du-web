import { useCallback, useEffect, useMemo, useState } from 'react'
import { ContentContext } from './context'
import { cacheDecision, readPublicCache, writePublicCache } from './cache'
import { fetchCatalogue, fetchDocumentBody, publishedVersion } from './remote'
import { publicDb } from '../lib/supabase'
import { normalizePath } from '../lib/paths'
import { useLocation } from 'react-router-dom'

export function ContentProvider({ children }) {
  const [catalogue, setCatalogue] = useState(null)
  const [degraded, setDegraded] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const { pathname } = useLocation()
  const reload = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    if (!publicDb) return
    let cancelled = false
    async function refresh() {
      const stored = readPublicCache()
      try {
        const { version, known } = await publishedVersion()
        const decision = cacheDecision({ stored, version, now: Date.now(), versionKnown: known })
        const next = decision === 'fresh' ? stored : await fetchCatalogue()
        if (cancelled) return
        setCatalogue(next)
        setDegraded(false)
        if (known && next !== stored) {
          try { writePublicCache(sessionStorage, next, version) } catch { /* Storage is optional. */ }
        }
      } catch {
        if (cancelled) return
        setCatalogue(stored)
        setDegraded(true)
      }
    }
    refresh()
    return () => { cancelled = true }
  }, [pathname, attempt])

  const value = useMemo(() => {
    if (!catalogue) return null
    const documents = catalogue.documents
    const byPath = new Map(documents.filter((doc) => doc.path).map((doc) => [normalizePath(doc.path), doc]))
    const restrictedByPath = new Map(catalogue.restricted.map((item) => [normalizePath(item.path), item]))
    const redirectByPath = new Map(catalogue.redirects.map((item) => [normalizePath(item.from_path), item.to_path]))
    return {
      site: catalogue.site,
      navigation: catalogue.navigation,
      documents,
      posts: documents.filter((doc) => doc.docType === 'post').sort((a, b) => String(b.date).localeCompare(String(a.date))),
      services: documents.filter((doc) => doc.docType === 'service'),
      findDocument: (pathname) => byPath.get(normalizePath(pathname)),
      findRestricted: (pathname) => restrictedByPath.get(normalizePath(pathname)),
      findRedirect: (pathname) => redirectByPath.get(normalizePath(pathname)),
      loadDocument: fetchDocumentBody,
      degraded,
      reload,
    }
  }, [catalogue, degraded, reload])

  if (!publicDb) return <main role="alert">The site database is not configured.</main>
  if (!value && degraded) return (
    <main className="du-status" role="alert">
      Site content is unavailable. <button onClick={reload}>Try again</button>
    </main>
  )
  if (!value) return <main className="du-loading" aria-label="Loading site" aria-busy="true" />
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>
}
