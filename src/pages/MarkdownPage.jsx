import { useEffect, useState } from 'react'
import { PageHero, Prose, Section } from '../components/ui'
import { loadDocumentHtml } from '../content'
import useDocumentTitle from '../lib/useDocumentTitle'

export default function MarkdownPage({ doc }) {
  const [loaded, setLoaded] = useState({ file: null, html: '' })
  useDocumentTitle(doc.title, doc.description)

  useEffect(() => {
    let cancelled = false
    loadDocumentHtml(doc).then((html) => !cancelled && setLoaded({ file: doc.file, html }))
    return () => {
      cancelled = true
    }
  }, [doc])

  const legal = doc.layout === 'legal'
  return (
    <article>
      <PageHero size="sm" eyebrow={doc.eyebrow ?? (legal ? 'Policies' : undefined)} title={doc.title} lead={doc.lead} />
      <Section narrow>
        {loaded.file === doc.file ? <Prose html={loaded.html} /> : <div className="du-loading" aria-busy="true" />}
      </Section>
    </article>
  )
}
