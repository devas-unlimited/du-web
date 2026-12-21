import { Accordion, Button, Card, CtaBand, FactGrid, FormPlaceholder, Gallery, Grid, Section, SectionHeading } from '../ui'
import Html from './Html'
import VideoEmbed from './VideoEmbed'
import './blocks.css'

export function Actions({ actions, light = false, className = '' }) {
  if (!actions?.length) return null
  return (
    <div className={`du-actions ${className}`.trim()}>
      {actions.map((action, i) => (
        <Button key={action.url + action.label} to={action.url} variant={i === 0 ? (light ? 'secondary' : 'primary') : light ? 'light' : 'outline'}>
          {action.label}
        </Button>
      ))}
    </div>
  )
}

function CardItem({ card }) {
  return (
    <Card
      to={card.url}
      image={card.image}
      eyebrow={card.eyebrow}
      title={card.title}
      footer={card.url && card.cta ? <span className="du-card__more">{card.cta.replace(/[»→]+$/, '').trim()} →</span> : null}
    >
      {card.icon && !card.image && <i className={`du-card__icon ${card.icon}`} aria-hidden="true" />}
      {card.body && <Html html={card.body} />}
      {card.gallery && <Gallery images={card.gallery.map((src) => ({ src }))} />}
    </Card>
  )
}

const isCallToAction = (s) => s.actions?.length && !s.cards && !s.gallery && !s.faq && !s.image && !s.video && !s.map && !s.form && (s.body?.length ?? 0) < 400

const headingTitle = (s) =>
  s.subtitle ? (
    <>
      {s.title} <span className="du-accent">{s.subtitle}</span>
    </>
  ) : (
    s.title
  )

export default function BlockSection({ section: s, index }) {
  const tone = index % 2 === 1 ? 'cream' : 'default'

  if (isCallToAction(s)) {
    return (
      <Section id={s.id} compact>
        <CtaBand eyebrow={s.eyebrow} title={headingTitle(s)} text={s.body && <Html html={s.body} inline />} actions={<Actions actions={s.actions} light />} />
      </Section>
    )
  }

  const split = s.image && s.body
  const onlyText = s.body && !split && !s.cards && !s.gallery && !s.faq && !s.video && !s.facts
  const center = !s.body || Boolean(s.cards || s.gallery) && (s.body?.length ?? 0) < 320

  return (
    <Section id={s.id} tone={tone} className="du-block">
      {split ? (
        <div className={`du-block__split${index % 2 ? ' is-reversed' : ''}`}>
          <div>
            {s.title && <SectionHeading eyebrow={s.eyebrow} title={headingTitle(s)} />}
            <Html html={s.body} className="du-prose" />
            <Actions actions={s.actions} />
          </div>
          <figure className="du-block__media">
            <img src={s.image} alt="" loading="lazy" decoding="async" />
          </figure>
        </div>
      ) : (
        <>
          {s.title && <SectionHeading eyebrow={s.eyebrow} title={headingTitle(s)} align={center ? 'center' : 'left'} />}
          {s.body && (
            <Html html={s.body} className={`du-prose du-block__body${onlyText ? ' is-reading' : ''}${center ? ' is-center' : ''}`} />
          )}
          {s.image && (
            <figure className="du-block__media du-block__media--wide">
              <img src={s.image} alt="" loading="lazy" decoding="async" />
            </figure>
          )}
        </>
      )}

      {s.video && <VideoEmbed src={s.video} title={s.title} />}
      {s.map && (
        <div className="du-map">
          <iframe src={s.map} title={s.title ? `Map – ${s.title}` : 'Map'} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </div>
      )}
      {s.facts && <FactGrid items={s.facts} />}
      {s.cards && (
        <Grid min={s.cards.length === 2 ? 360 : 260} className="du-block__cards">
          {s.cards.map((card, i) => (
            <CardItem key={`${card.title}-${i}`} card={card} />
          ))}
        </Grid>
      )}
      {s.gallery && <Gallery images={s.gallery.map((src) => ({ src }))} />}
      {s.faq && (
        <div className="du-block__faq">
          <Accordion items={s.faq.map((f) => ({ question: f.question, answer: <Html html={f.answer} /> }))} />
        </div>
      )}
      {s.form && <FormPlaceholder />}
      {!split && <Actions actions={s.actions} className={center ? 'is-center' : ''} />}
    </Section>
  )
}
