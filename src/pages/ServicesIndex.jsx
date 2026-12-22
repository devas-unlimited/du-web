import { useMemo, useState } from 'react'
import { Card, Grid, PageHero, Section, SectionHeading } from '../components/ui'
import { useContent } from '../content'
import { normalizePath } from '../lib/paths'
import useDocumentTitle from '../lib/useDocumentTitle'
import './ServicesIndex.css'

const matches = (doc, query) => `${doc.title} ${doc.description ?? ''}`.toLowerCase().includes(query)

function categoriesFrom(navigation, documents, services) {
  const byPath = new Map(documents.map((d) => [normalizePath(d.path), d]))
  const offer = navigation.items.find((item) => item.groups)
  const groups = (offer?.groups ?? []).map((group) => ({
    label: group.label,
    id: group.url.split('#')[1] || 'attune-to-the-devas',
    items: group.links.map((link) => byPath.get(normalizePath(link.url))).filter(Boolean),
  }))
  const listed = new Set(groups.flatMap((g) => g.items.map((d) => d.path)))
  const rest = services.filter((s) => !listed.has(s.path))
  if (rest.length) groups.push({ label: 'More offerings', id: 'more-offerings', items: rest })
  return groups
}

export default function ServicesIndex() {
  const { documents, navigation, services } = useContent()
  const [query, setQuery] = useState('')
  useDocumentTitle('Our Offerings', 'Explore guidance sessions, spiritual practice classes and energy cleansing offerings.')
  const q = query.trim().toLowerCase()
  const categories = useMemo(() => categoriesFrom(navigation, documents, services), [navigation, documents, services])
  const filtered = useMemo(() => categories.map((c) => ({ ...c, items: c.items.filter((d) => matches(d, q)) })), [categories, q])
  const total = filtered.reduce((n, c) => n + c.items.length, 0)

  return (
    <>
      <PageHero
        eyebrow="What we offer"
        title="Explore our offerings"
        lead="Guidance sessions, spiritual practice and cleansing work — choose the path that supports your journey inward."
      >
        <div className="du-services__search">
          <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <label htmlFor="du-services-search" className="du-visually-hidden">
            Search offerings
          </label>
          <input id="du-services-search" type="search" placeholder="Search offerings…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <nav className="du-services__chips" aria-label="Categories">
          {categories.map((c) => (
            <a key={c.id} href={`#${c.id}`}>
              {c.label}
            </a>
          ))}
        </nav>
      </PageHero>
      {total === 0 && (
        <Section>
          <p className="du-services__empty">No offerings match “{query}”.</p>
        </Section>
      )}
      {filtered.map(
        (c, i) =>
          c.items.length > 0 && (
            <Section key={c.id} id={c.id} tone={i % 2 ? 'cream' : 'default'}>
              <SectionHeading eyebrow="Offerings" title={c.label} />
              <Grid>
                {c.items.map((d) => (
                  <Card key={d.path} to={d.path} image={d.image} title={d.title} footer={<span className="du-card__more">Learn more →</span>}>
                    <p className="du-clamp-3">{d.description}</p>
                  </Card>
                ))}
              </Grid>
            </Section>
          ),
      )}
    </>
  )
}
