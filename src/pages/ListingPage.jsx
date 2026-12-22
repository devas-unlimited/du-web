import BlockHero from '../components/blocks/BlockHero'
import { Button, Section } from '../components/ui'
import useDocument from '../lib/useDocument'
import useDocumentTitle from '../lib/useDocumentTitle'

export function QueryStatus({ result }) {
  return (
    <Section compact>
      {result.error ? (
        <div role="alert">
          <p>Unable to load this content.</p>
          <Button onClick={result.retry}>Try again</Button>
        </div>
      ) : <div className="du-loading" aria-busy="true" aria-label="Loading" />}
    </Section>
  )
}

export default function ListingPage({ doc, component: Listing }) {
  const result = useDocument(doc)
  useDocumentTitle(doc.seoTitle, doc.seoDescription, {
    image: doc.ogImage, canonical: doc.canonicalUrl, indexable: doc.indexable,
  })
  return (
    <>
      <BlockHero hero={result.data?.hero ?? doc.hero} fallbackTitle={doc.title} />
      {result.data ? <Listing sections={result.data.sections} /> : <QueryStatus result={result} />}
    </>
  )
}
