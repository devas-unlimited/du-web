import { useEffect, useState } from 'react'
import { useContent } from '../content'

/** Loads the full document body. File pages are code-split; database pages are fetched one route at a time. */
export default function useDocument(doc) {
  const { loadDocument } = useContent()
  const [state, setState] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    if (!doc?.path) return undefined
    let cancelled = false
    loadDocument(doc)
      .then((data) => !cancelled && setState({ key: doc.path, data, error: null }))
      .catch((error) => !cancelled && setState({ key: doc.path, data: null, error }))
    return () => {
      cancelled = true
    }
  }, [doc, loadDocument])

  if (state.key !== doc?.path) return { data: null, error: null, loading: Boolean(doc) }
  return { data: state.data, error: state.error, loading: !state.data && !state.error }
}
