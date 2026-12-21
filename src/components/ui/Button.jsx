import SmartLink from './SmartLink'
import './Button.css'

/**
 * variant: primary | secondary | outline | ghost | light
 * size: sm | md | lg
 * Renders a link when `to` is given, otherwise a <button>.
 */
export default function Button({ to, variant = 'primary', size = 'md', icon, iconEnd, className = '', children, ...props }) {
  const classes = `du-button du-button--${variant} du-button--${size} ${className}`.trim()
  const content = (
    <>
      {icon && <i className={icon} aria-hidden="true" />}
      <span>{children}</span>
      {iconEnd && <i className={iconEnd} aria-hidden="true" />}
    </>
  )
  if (to) {
    return (
      <SmartLink to={to} className={classes} {...props}>
        {content}
      </SmartLink>
    )
  }
  return (
    <button type="button" className={classes} {...props}>
      {content}
    </button>
  )
}
