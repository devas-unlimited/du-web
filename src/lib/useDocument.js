import { useEffect, useState } from 'react'
import { loadDocument } from '../content'

/** Lazily loads the full body of a content document (code-split per page). */
export default function useDocument(doc) {
  const [state, setState] = useState({ file: null, data: null })
  useEffect(() => {
    let cancelled = false
    loadDocument(doc).then((data) => !cancelled && setState({ file: doc.file, data }))
    return () => {
      cancelled = true
    }
  }, [doc])
  return state.file === doc.file ? state.data : null
}
