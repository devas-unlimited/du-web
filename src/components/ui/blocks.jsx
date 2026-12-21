import { useState } from 'react'
import Button from './Button'
import './blocks.css'

/** Key facts such as duration, delivery mode and price. items: [{ icon, label, value }] */
export function FactGrid({ items }) {
  return (
    <dl className="du-facts">
      {items.map((item) => (
        <div key={item.label} className="du-fact">
          {item.icon && <i className={`du-fact__icon ${item.icon}`} aria-hidden="true" />}
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Styled container for trusted HTML produced from the repo's Markdown content. */
export function Prose({ html, className = '' }) {
  return <div className={`du-prose ${className}`.trim()} dangerouslySetInnerHTML={{ __html: html }} />
}

/** FAQ list. items: [{ question, answer }] — answer may be a string or JSX. */
export function Accordion({ items }) {
  return (
    <div className="du-accordion">
      {items.map((item) => (
        <details key={item.question} className="du-accordion__item">
          <summary>
            <span>{item.question}</span>
            <i className="fa-solid fa-plus" aria-hidden="true" />
          </summary>
          <div className="du-accordion__answer">{item.answer}</div>
        </details>
      ))}
    </div>
  )
}

export function Testimonial({ quote, name, role, rating = 5 }) {
  return (
    <figure className="du-testimonial">
      <div className="du-testimonial__stars" aria-label={`${rating} out of 5 stars`}>
        {'★'.repeat(rating)}
      </div>
      <blockquote>{quote}</blockquote>
      <figcaption>
        <strong>{name}</strong>
        {role && <span>{role}</span>}
      </figcaption>
    </figure>
  )
}

/** tiers: [{ name, price, note, features: [], highlighted, cta: { label, to } }] */
export function PricingTable({ tiers }) {
  return (
    <div className="du-pricing">
      {tiers.map((tier) => (
        <div key={tier.name} className={`du-pricing__tier${tier.highlighted ? ' is-highlighted' : ''}`}>
          {tier.highlighted && <span className="du-pricing__flag">Best value</span>}
          <h3>{tier.name}</h3>
          <div className="du-pricing__price">{tier.price}</div>
          {tier.note && <p className="du-pricing__note">{tier.note}</p>}
          {tier.features?.length > 0 && (
            <ul>
              {tier.features.map((feature) => (
                <li key={feature}>
                  <i className="fa-solid fa-check" aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>
          )}
          {tier.cta && (
            <Button to={tier.cta.to} variant={tier.highlighted ? 'primary' : 'outline'} className="du-pricing__cta">
              {tier.cta.label}
            </Button>
          )}
        </div>
      ))}
    </div>
  )
}

/** images: [{ src, alt }] with a simple lightbox. */
export function Gallery({ images }) {
  const [active, setActive] = useState(null)
  return (
    <>
      <div className="du-gallery">
        {images.map((image, index) => (
          <button key={image.src} type="button" className="du-gallery__item" onClick={() => setActive(index)}>
            <img src={image.src} alt={image.alt ?? ''} loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
      {active !== null && (
        <div className="du-lightbox" role="dialog" aria-modal="true" onClick={() => setActive(null)}>
          <img src={images[active].src} alt={images[active].alt ?? ''} />
          <button type="button" className="du-lightbox__close" aria-label="Close">
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  )
}

export function CtaBand({ eyebrow, title, text, actions }) {
  return (
    <div className="du-cta">
      <div>
        {eyebrow && <div className="du-cta__eyebrow">{eyebrow}</div>}
        <h2 className="du-cta__title">{title}</h2>
        {text && <p className="du-cta__text">{text}</p>}
      </div>
      {actions && <div className="du-cta__actions">{actions}</div>}
    </div>
  )
}

/** Stand-in for forms until they are connected to Supabase. */
export function FormPlaceholder({ title = 'Registration form', text = 'Online registration will be available soon. Please contact us to register.' }) {
  return (
    <div className="du-form-placeholder">
      <i className="fa-regular fa-envelope" aria-hidden="true" />
      <strong>{title}</strong>
      <p>{text}</p>
      <Button to="/contact-us/" variant="outline" size="sm">
        Contact us
      </Button>
    </div>
  )
}
