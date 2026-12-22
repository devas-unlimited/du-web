import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import BlockHero from '../components/blocks/BlockHero'
import BlockSection from '../components/blocks/BlockSection'
import { Button, Card, CtaBand, Grid, Section, SectionHeading } from '../components/ui'
import { useContent } from '../content'
import useDocument from '../lib/useDocument'
import useDocumentTitle from '../lib/useDocumentTitle'

function RelatedServices({ doc }) {
  const { services } = useContent()
  const related = services.filter((s) => s.path !== doc.path)
  const sameCategory = related.filter((s) => s.category && s.category === doc.category)
  const picks = [...sameCategory, ...related.filter((s) => !sameCategory.includes(s))].slice(0, 3)
  return (
    <Section tone="sand">
      <SectionHeading eyebrow="Continue exploring" title="Other offerings" align="center" />
      <Grid>
        {picks.map((s) => (
          <Card key={s.path} to={s.path} image={s.image} eyebrow={s.category} title={s.title} footer={<span className="du-card__more">Learn more →</span>}>
            <p className="du-clamp-3">{s.description}</p>
          </Card>
        ))}
      </Grid>
      <div className="du-actions is-center" style={{ marginTop: 40 }}>
        <Button to="/services/" variant="outline">
          View all offerings
        </Button>
      </div>
    </Section>
  )
}

export default function BlockPage({ doc }) {
  const { data, error } = useDocument(doc)
  const { hash } = useLocation()
  useDocumentTitle(doc.path === '/' ? undefined : doc.seoTitle || doc.title, doc.seoDescription || doc.description, {
    canonical: doc.canonicalUrl,
    image: doc.ogImage || doc.image,
    indexable: doc.indexable,
  })

  useEffect(() => {
    if (data && hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  }, [data, hash])

  return (
    <article className={`du-page du-page--${doc.layout}`}>
      <BlockHero hero={data?.hero ?? doc.hero} fallbackTitle={doc.title} />
      {error ? (
        <Section>
          <p role="alert">This page could not be loaded. Please try again.</p>
        </Section>
      ) : data ? (
        data.sections?.map((section, i) => <BlockSection key={`${section.id ?? section.title ?? 's'}-${i}`} section={section} index={i} />)
      ) : (
        <div className="du-loading" aria-busy="true" />
      )}
      {data && doc.layout === 'service' && (
        <>
          <RelatedServices doc={doc} />
          <Section compact>
            <CtaBand
              eyebrow="Have a question?"
              title="We are happy to guide you"
              text="Not sure which offering is right for you? Reach out and we will help you choose."
              actions={
                <Button to="/contact-us/" variant="secondary">
                  Contact us
                </Button>
              }
            />
          </Section>
        </>
      )}
    </article>
  )
}
