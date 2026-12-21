import './primitives.css'

export function Container({ narrow = false, className = '', children }) {
  return <div className={`du-container${narrow ? ' du-container--narrow' : ''} ${className}`.trim()}>{children}</div>
}

/** tone: default | cream | sand | maroon | green */
export function Section({ tone = 'default', compact = false, narrow = false, id, className = '', children }) {
  return (
    <section id={id} className={`du-section du-section--${tone}${compact ? ' du-section--compact' : ''} ${className}`.trim()}>
      <Container narrow={narrow}>{children}</Container>
    </section>
  )
}

export function SectionHeading({ eyebrow, title, lead, align = 'left', as: Tag = 'h2' }) {
  return (
    <header className={`du-heading du-heading--${align}`}>
      {eyebrow && <div className="du-eyebrow">{eyebrow}</div>}
      <Tag className="du-heading__title">{title}</Tag>
      {lead && <p className="du-heading__lead">{lead}</p>}
    </header>
  )
}

export function Grid({ min = 280, className = '', children }) {
  return (
    <div className={`du-grid ${className}`.trim()} style={{ '--du-grid-min': `${min}px` }}>
      {children}
    </div>
  )
}

/** tone: gold | green | maroon */
export function Badge({ tone = 'gold', children }) {
  return <span className={`du-badge${tone === 'gold' ? '' : ` du-badge--${tone}`}`}>{children}</span>
}

export function Icon({ name, className = '', label }) {
  return <i className={`${name} ${className}`.trim()} aria-hidden={label ? undefined : 'true'} aria-label={label} />
}
