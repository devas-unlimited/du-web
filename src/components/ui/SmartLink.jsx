import { Link } from 'react-router-dom'
import { isExternalUrl } from '../../lib/paths'

/** Router link for internal paths, plain anchor for in-page hashes and external URLs (new tab for http). */
export default function SmartLink({ to, children, ...props }) {
  // In-page anchors use native scrolling (see scroll-padding-top in base.css).
  if (to.startsWith('#')) {
    return (
      <a href={to} {...props}>
        {children}
      </a>
    )
  }
  if (isExternalUrl(to)) {
    const external = /^https?:/i.test(to)
    return (
      <a href={to} {...(external && { target: '_blank', rel: 'noopener noreferrer' })} {...props}>
        {children}
      </a>
    )
  }
  return (
    <Link to={to} {...props}>
      {children}
    </Link>
  )
}
