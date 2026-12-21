import {
  Accordion,
  Badge,
  Button,
  Card,
  CtaBand,
  FactGrid,
  FormPlaceholder,
  Gallery,
  Grid,
  PageHero,
  PricingTable,
  Prose,
  Section,
  SectionHeading,
  Testimonial,
} from '../components/ui'
import useDocumentTitle from '../lib/useDocumentTitle'

const IMG = '/wp-content/uploads/2026/03/du-service-images-2.webp'
const COLORS = ['maroon', 'maroon-dark', 'gold', 'gold-dark', 'green', 'ink', 'text', 'muted', 'cream', 'sand']

/** Dev-only overview of the design system (route registered only in development). */
export default function Styleguide() {
  useDocumentTitle('Styleguide')
  return (
    <>
      <PageHero
        eyebrow="Design system"
        title="Devas Unlimited UI"
        lead="Tokens and components used to rebuild the site."
        actions={
          <>
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
          </>
        }
      />

      <Section>
        <SectionHeading eyebrow="Tokens" title="Colours & type" />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 32 }}>
          {COLORS.map((c) => (
            <div key={c} style={{ width: 110, fontSize: 12 }}>
              <div style={{ height: 64, borderRadius: 12, background: `var(--du-${c})`, border: '1px solid var(--du-line)' }} />
              {c}
            </div>
          ))}
        </div>
        <Prose html="<h2>Display heading (Cormorant)</h2><p>Body text in Poppins. <a href='#'>A link</a>, <strong>bold</strong> and <em>italic</em>.</p><ul><li>List item</li><li>Another item</li></ul><blockquote>The Devas remind us that we create our future through our thoughts, words and actions.</blockquote>" />
        <p>
          <Badge>New</Badge> <Badge tone="green">Online</Badge> <Badge tone="maroon">Sold out</Badge>
        </p>
        <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Button size="sm">Small</Button>
          <Button size="lg" icon="fa-solid fa-calendar">
            Large with icon
          </Button>
          <Button variant="ghost" iconEnd="fa-solid fa-arrow-right">
            Ghost
          </Button>
        </p>
      </Section>

      <Section tone="cream">
        <SectionHeading eyebrow="Blocks" title="Facts, cards and pricing" align="center" />
        <FactGrid
          items={[
            { icon: 'fa-solid fa-clock', label: 'Duration', value: '45 minutes' },
            { icon: 'fa-solid fa-video', label: 'Delivery', value: 'Online via Zoom' },
            { icon: 'fa-solid fa-indian-rupee-sign', label: 'Within India', value: '₹2900' },
            { icon: 'fa-solid fa-dollar-sign', label: 'International', value: '$99' },
          ]}
        />
        <div style={{ height: 40 }} />
        <Grid>
          <Card to="/deva-session/" image={IMG} eyebrow="Devic Guidance" title="Deva Session">
            A sacred channeled meeting with the Devas for personal and spiritual transformation.
          </Card>
          <Card to="/aura-reading-session/" eyebrow="Devic Guidance" title="Aura Reading Session">
            Card without an image.
          </Card>
          <Card title="Static card" footer={<Button variant="ghost" size="sm">Read more</Button>}>
            Cards can have a footer.
          </Card>
        </Grid>
        <div style={{ height: 40 }} />
        <PricingTable
          tiers={[
            { name: 'Early bird', price: '₹45,000', note: 'Until 30 Nov', features: ['Accommodation', 'All meals'], cta: { label: 'Register', to: '/contact-us/' } },
            { name: 'Regular', price: '₹52,000', features: ['Accommodation', 'All meals', 'Transport'], highlighted: true, cta: { label: 'Register', to: '/contact-us/' } },
          ]}
        />
      </Section>

      <Section>
        <SectionHeading eyebrow="Blocks" title="FAQ, testimonials, gallery" />
        <Accordion
          items={[
            { question: 'Can anyone have a Deva Session?', answer: 'Not everyone may be ready; a spiritual detox may be recommended first.' },
            { question: 'How do I prepare?', answer: 'Take a saltwater bath and meditate before the session.' },
          ]}
        />
        <div style={{ height: 40 }} />
        <Grid>
          <Testimonial quote="A deeply peaceful and transformative experience." name="Hema Mullaguru" role="Retreat participant" />
          <Testimonial quote="The guidance I received changed how I see my life." name="Participant" rating={4} />
        </Grid>
        <div style={{ height: 40 }} />
        <Gallery images={[{ src: IMG }, { src: '/images/brand/logo.png' }]} />
      </Section>

      <Section tone="maroon">
        <SectionHeading eyebrow="Tones" title="Maroon section" lead="Sections support cream, sand, maroon and green tones." />
      </Section>

      <Section>
        <CtaBand
          eyebrow="Begin here"
          title="New to Devas Unlimited?"
          text="Explore retreats, guided programs and sacred offerings."
          actions={<Button variant="secondary" to="/services/">Explore offerings</Button>}
        />
        <div style={{ height: 40 }} />
        <FormPlaceholder />
      </Section>
    </>
  )
}
