import { useCallback } from 'react'
import { useContent } from '../content'
import useQuery from './useQuery'

/** Fetch the published body only for the current route. */
export default function useDocument(doc) {
  const { loadDocument } = useContent()
  const load = useCallback(() => loadDocument(doc), [doc, loadDocument])
  return useQuery(`${doc.path}:${doc.updated_at}`, load)
}
