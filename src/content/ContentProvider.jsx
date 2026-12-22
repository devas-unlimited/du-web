import { useCallback, useEffect, useMemo, useState } from 'react'
import { ContentContext } from './context'
import { cacheDecision, readPublicCache, writePublicCache } from './cache'
import { fileDocuments, fileNavigation, fileRestricted, fileSite, isStaticDocument, loadFileDocument } from './files'
import { fetchCatalogue, fetchDatabaseDocument, mergeDocuments, publishedVersion } from './remote'
import { supabase, supabaseConfigured } from '../lib/supabase'
import { normalizePath } from '../lib/paths'

function catalogueFromFiles() {
  return {
    site: fileSite,
    navigation: fileNavigation,
    documents: fileDocuments,
    restricted: fileRestricted,
    redirects: [],
    origin: 'files',
  }
}

function applyRemote(remote) {
  return {
    site: remote.site ? { ...fileSite, ...remote.site, contact: remote.site.contact ?? fileSite.contact, footer: remote.site.footer ?? fileSite.footer } : fileSite,
    navigation: remote.navigation?.items?.length ? remote.navigation : fileNavigation,
    documents: mergeDocuments(fileDocuments, remote.documents, isStaticDocument),
    restricted: remote.restricted?.length ? remote.restricted : fileRestricted,
    redirects: remote.redirects ?? [],
    origin: 'database',
  }
}

export function ContentProvider({ children }) {
  const [catalogue, setCatalogue] = useState(catalogueFromFiles)
  const [degraded, setDegraded] = useState(false)

  const reload = useCallback(async () => {
    if (!supabase) return
    try {
      const { version, known } = await publishedVersion()
      const stored = readPublicCache()
      const decision = cacheDecision({ stored, version, now: Date.now(), versionKnown: known })
      if (decision === 'fresh') {
        setCatalogue(applyRemote(stored))
        setDegraded(false)
        return
      }
      const remote = await fetchCatalogue()
      if (known) writePublicCache(sessionStorage, remote, version)
      setCatalogue(applyRemote(remote))
      setDegraded(false)
    } catch {
      const stored = readPublicCache()
      if (stored?.documents?.length) {
        setCatalogue(applyRemote(stored))
        setDegraded(true)
        return
      }
      setCatalogue(catalogueFromFiles())
      setDegraded(supabaseConfigured)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    reload().catch(() => {
      if (!cancelled) setDegraded(supabaseConfigured)
    })
    return () => {
      cancelled = true
    }
  }, [reload])

  const loadDocument = useCallback((doc) => (doc?.source === 'database' ? fetchDatabaseDocument(doc) : loadFileDocument(doc)), [])

  const value = useMemo(() => {
    const documents = catalogue.documents
    const byPath = new Map(documents.filter((doc) => doc.path).map((doc) => [normalizePath(doc.path), doc]))
    const restrictedByPath = new Map(catalogue.restricted.map((item) => [normalizePath(item.path), item]))
    const redirectByPath = new Map(catalogue.redirects.map((item) => [normalizePath(item.from_path), item.to_path]))
    return {
      site: catalogue.site,
      navigation: catalogue.navigation,
      documents,
      posts: documents.filter((doc) => doc.collection === 'posts').sort((a, b) => String(b.date).localeCompare(String(a.date))),
      services: documents.filter((doc) => doc.collection === 'services'),
      findDocument: (pathname) => byPath.get(normalizePath(pathname)),
      findRestricted: (pathname) => restrictedByPath.get(normalizePath(pathname)),
      findRedirect: (pathname) => redirectByPath.get(normalizePath(pathname)),
      loadDocument,
      degraded,
      origin: catalogue.origin,
      reload,
      configured: supabaseConfigured,
    }
  }, [catalogue, degraded, loadDocument, reload])

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>
}
