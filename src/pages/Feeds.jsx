import { useSearchParams } from 'react-router-dom'
import { Card, Grid, Section, SectionHeading } from '../components/ui'
import Html from '../components/blocks/Html'
import { fetchAnnouncementCategories, fetchAnnouncements, fetchEvents } from '../content/queries'
import { formatDate } from '../lib/format'
import useQuery from '../lib/useQuery'
import { QueryStatus } from './ListingPage'
import './ShopPage.css'

const loadNews = () => Promise.all([fetchAnnouncementCategories(), fetchAnnouncements()])

export function WhatsNew() {
  const [params, setParams] = useSearchParams()
  const result = useQuery('news', loadNews)
  if (!result.data) return <QueryStatus result={result} />
  const [categories, items] = result.data
  const bySlug = new Map(categories.map((category) => [category.slug, category]))
  const active = bySlug.get(params.get('tab'))
  const visible = active ? items.filter((item) => item.category === active.slug) : items
  return (
    <Section>
      <nav className="du-shop__tabs" aria-label="Categories">
        <button className={!active ? 'is-active' : ''} aria-pressed={!active} onClick={() => setParams({})}>All</button>
        {categories.map((category) => (
          <button key={category.slug} className={active === category ? 'is-active' : ''}
            aria-pressed={active === category} onClick={() => setParams({ tab: category.slug })}>
            {category.label}
          </button>
        ))}
      </nav>
      {active && <SectionHeading title={active.label} lead={active.description} />}
      {!visible.length && <p role="status">No updates yet.</p>}
      <Grid>
        {visible.map((item) => (
          <Card key={item.id} title={item.title} image={item.image} eyebrow={bySlug.get(item.category)?.label}
            to={item.cta_url} footer={item.cta_url && <span className="du-card__more">{item.cta_label}</span>}>
            <p style={{ whiteSpace: 'pre-line' }}>{item.body}</p>
          </Card>
        ))}
      </Grid>
    </Section>
  )
}

function EventCard({ event, group }) {
  const recording = group === 'recordings'
  const link = recording ? event.recording_path : group === 'upcoming'
    ? event.page_path || event.registration_url : event.video_url || event.page_path
  const dates = event.date_label || [event.start_date, event.end_date].filter(Boolean).map(formatDate).join(' - ')
  const meta = [dates, event.location, event.mode?.replace('_', ' ')].filter(Boolean).join(' · ')
  return (
    <Card title={event.title} image={event.image} eyebrow={meta} to={link}>
      <p>{recording ? event.recording_note : event.summary}</p>
    </Card>
  )
}

export function Events({ sections }) {
  const result = useQuery('events', fetchEvents)
  if (!result.data) return <QueryStatus result={result} />
  return sections.map((section, index) => {
    const rows = result.data[section.id]
    if (!Array.isArray(rows)) return null
    return (
      <Section key={section.id} id={section.id} tone={index % 2 ? 'cream' : 'default'}>
        <SectionHeading title={section.title} eyebrow={section.eyebrow} />
        {section.body && <Html html={section.body} className="du-prose" />}
        {!rows.length && <p role="status">No events to display.</p>}
        <Grid>
          {rows.map((event) => <EventCard key={event.id} event={event} group={section.id} />)}
        </Grid>
      </Section>
    )
  })
}
