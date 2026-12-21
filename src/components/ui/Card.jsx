import SmartLink from './SmartLink'
import './Card.css'

/** Content card; the whole card becomes a link when `to` is set. */
export default function Card({ to, image, imageAlt = '', eyebrow, title, children, footer, className = '' }) {
  const body = (
    <>
      {image && (
        <div className="du-card__media">
          <img src={image} alt={imageAlt} loading="lazy" decoding="async" />
        </div>
      )}
      <div className="du-card__body">
        {eyebrow && <div className="du-card__eyebrow">{eyebrow}</div>}
        {title && <h3 className="du-card__title">{title}</h3>}
        {children && <div className="du-card__text">{children}</div>}
        {footer && <div className="du-card__footer">{footer}</div>}
      </div>
    </>
  )
  const classes = `du-card${to ? ' du-card--link' : ''} ${className}`.trim()
  return to ? (
    <SmartLink to={to} className={classes}>
      {body}
    </SmartLink>
  ) : (
    <article className={classes}>{body}</article>
  )
}
