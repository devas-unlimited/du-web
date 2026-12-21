import { useEffect } from 'react'
import { site } from '../content'

export default function useDocumentTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} – ${site.name}` : `${site.name} – ${site.tagline}`
    document.querySelector('meta[name="description"]')?.setAttribute('content', description || site.tagline)
  }, [title, description])
}
