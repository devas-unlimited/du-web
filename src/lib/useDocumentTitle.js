import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useContent } from '../content'

const absolute = (url, path) => {
  if (!path) return undefined
  if (/^https?:/i.test(path)) return path
  return `${String(url || '').replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`
}

function setMeta(name, content) {
  if (!content) return
  let tag = document.querySelector(`meta[name="${name}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute('name', name)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function setProperty(property, content) {
  if (!content) return
  let tag = document.querySelector(`meta[property="${property}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute('property', property)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

export default function useDocumentTitle(title, description, seo = {}) {
  const { site } = useContent()
  const { pathname } = useLocation()

  useEffect(() => {
    const name = site?.name || 'Devas Unlimited'
    const pageTitle = seo.title || title
    document.title = pageTitle ? `${pageTitle} – ${name}` : `${name}${site?.tagline ? ` – ${site.tagline}` : ''}`
    const summary = seo.description || description || site?.tagline || ''
    setMeta('description', summary)
    setMeta('robots', seo.indexable === false ? 'noindex, nofollow' : 'index, follow')
    const canonical = seo.canonical || absolute(site?.url, pathname.endsWith('/') ? pathname : `${pathname}/`)
    let link = document.querySelector('link[rel="canonical"]')
    if (canonical) {
      if (!link) {
        link = document.createElement('link')
        link.rel = 'canonical'
        document.head.appendChild(link)
      }
      link.href = canonical
    }
    const image = absolute(site?.url, seo.image || site?.logo)
    setProperty('og:title', document.title)
    setProperty('og:description', summary)
    setProperty('og:url', canonical)
    setProperty('og:image', image)
    setMeta('twitter:card', 'summary_large_image')
    setMeta('twitter:image', image)
  }, [title, description, seo.title, seo.description, seo.canonical, seo.image, seo.indexable, site, pathname])
}
