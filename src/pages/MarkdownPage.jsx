import { PageHero, Prose, Section } from '../components/ui'
import useDocument from '../lib/useDocument'
import useDocumentTitle from '../lib/useDocumentTitle'

export default function MarkdownPage({ doc }) {
  const html = useDocument(doc)
  useDocumentTitle(doc.title, doc.description)
  return (
    <article>
      <PageHero size="sm" eyebrow={doc.eyebrow ?? (doc.layout === 'legal' ? 'Policies' : undefined)} title={doc.title} lead={doc.lead} />
      <Section narrow>{html ? <Prose html={html} /> : <div className="du-loading" aria-busy="true" />}</Section>
    </article>
  )
}
