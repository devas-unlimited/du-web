import { Link } from 'react-router-dom'
import { isExternalUrl } from '../../lib/paths'

/** Router link for internal paths, plain anchor (new tab for http) for external URLs. */
export default function SmartLink({ to, children, ...props }) {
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
