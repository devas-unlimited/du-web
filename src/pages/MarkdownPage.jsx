import { PageHero, Prose, Section } from '../components/ui'
import useDocument from '../lib/useDocument'
import useDocumentTitle from '../lib/useDocumentTitle'

export default function MarkdownPage({ doc }) {
  const { data: html, error } = useDocument(doc)
  useDocumentTitle(doc.title, doc.description, { indexable: doc.indexable !== false })
  return (
    <article>
      <PageHero size="sm" eyebrow={doc.eyebrow ?? (doc.layout === 'legal' ? 'Policies' : undefined)} title={doc.title} lead={doc.lead} />
      <Section narrow>{error ? <p role="alert">This page could not be loaded. Please try again.</p> : html ? <Prose html={html} /> : <div className="du-loading" aria-busy="true" />}</Section>
    </article>
  )
}
