import { Container } from './primitives'
import './PageHero.css'

/**
 * Page header. With `image` it becomes a full-bleed photo hero with an overlay;
 * size: sm (inner/legal pages) | md | lg (landing pages).
 */
export default function PageHero({ eyebrow, title, lead, actions, image, size = 'md', align = 'center', children }) {
  return (
    <section
      className={`du-hero du-hero--${size} du-hero--${align}${image ? ' du-hero--image' : ''}`}
      style={image ? { '--du-hero-image': `url("${image}")` } : undefined}
    >
      <Container>
        <div className="du-hero__content">
          {eyebrow && <div className="du-hero__eyebrow">{eyebrow}</div>}
          <h1 className="du-hero__title">{title}</h1>
          {lead && <p className="du-hero__lead">{lead}</p>}
          {actions && <div className="du-hero__actions">{actions}</div>}
          {children}
        </div>
      </Container>
    </section>
  )
}
