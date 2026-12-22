import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { useContent } from '../content'
import { normalizePath } from '../lib/paths'
import { Badge, Button, SmartLink } from './ui'
import './Header.css'

const linksOf = (item) => [item, ...(item.links ?? []), ...(item.groups ?? []).flatMap((g) => [g, ...g.links])]
const pathOf = (url) => normalizePath(url.split('#')[0] || '/')

function LinkLabel({ link }) {
  return (
    <>
      {link.label}
      {link.badge && <Badge>{link.badge}</Badge>}
    </>
  )
}

function MegaPanel({ item }) {
  return (
    <div className="du-nav__panel du-nav__panel--mega">
      <div className="du-nav__mega">
        {item.groups.map((group) => (
          <div key={group.label} className="du-nav__group">
            <SmartLink to={group.url} className="du-nav__group-title">
              {group.label}
            </SmartLink>
            <ul>
              {group.links.map((link) => (
                <li key={link.url}>
                  <SmartLink to={link.url}>
                    <LinkLabel link={link} />
                  </SmartLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="du-nav__mega-footer">
        <span>Not sure where to begin?</span>
        <Button to={item.url} variant="ghost" size="sm" iconEnd="fa-solid fa-arrow-right">
          Explore all offerings
        </Button>
      </div>
    </div>
  )
}

function DropdownPanel({ item }) {
  return (
    <div className="du-nav__panel">
      <ul>
        {item.links.map((link) => (
          <li key={link.url}>
            <SmartLink to={link.url}>
              <LinkLabel link={link} />
            </SmartLink>
          </li>
        ))}
      </ul>
    </div>
  )
}

function DesktopNav({ activePath }) {
  const { navigation } = useContent()
  const [open, setOpen] = useState(null)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !ref.current?.contains(event.target)) setOpen(null)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('pointerdown', close)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('pointerdown', close)
    }
  }, [open])

  return (
    <nav className="du-nav" aria-label="Main" ref={ref}>
      <ul className="du-nav__list">
        {navigation.items.map((item) => {
          const hasPanel = Boolean(item.groups || item.links)
          const active = linksOf(item).some((link) => pathOf(link.url) === activePath)
          return (
            <li
              key={item.label}
              className={`du-nav__item${open === item.label ? ' is-open' : ''}${item.groups ? ' has-mega' : ''}`}
              onMouseEnter={() => hasPanel && setOpen(item.label)}
              onMouseLeave={() => hasPanel && setOpen(null)}
            >
              <SmartLink to={item.url} className={`du-nav__link${active ? ' is-active' : ''}`}>
                {item.label}
              </SmartLink>
              {hasPanel && (
                <button
                  type="button"
                  className="du-nav__caret"
                  aria-label={`${item.label} menu`}
                  aria-expanded={open === item.label}
                  onClick={() => setOpen(open === item.label ? null : item.label)}
                >
                  <i className="fa-solid fa-chevron-down" aria-hidden="true" />
                </button>
              )}
              {hasPanel && (item.groups ? <MegaPanel item={item} /> : <DropdownPanel item={item} />)}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function MobileDrawer({ open, onClose }) {
  const { navigation } = useContent()
  const [expanded, setExpanded] = useState(() => new Set())
  const toggle = (key) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => event.key === 'Escape' && onClose()
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const sub = (key, label, url, links, depth) => (
    <li key={key} className={`du-drawer__item depth-${depth}${expanded.has(key) ? ' is-open' : ''}`}>
      <div className="du-drawer__row">
        <SmartLink to={url}>{label}</SmartLink>
        <button type="button" aria-label={`Toggle ${label}`} aria-expanded={expanded.has(key)} onClick={() => toggle(key)}>
          <i className="fa-solid fa-chevron-down" aria-hidden="true" />
        </button>
      </div>
      <ul className="du-drawer__sub">{links}</ul>
    </li>
  )
  const leaf = (link) => (
    <li key={link.url + link.label} className="du-drawer__item">
      <div className="du-drawer__row">
        <SmartLink to={link.url}>
          <LinkLabel link={link} />
        </SmartLink>
      </div>
    </li>
  )

  // Portaled: the header's backdrop-filter would otherwise become the containing block of this fixed overlay.
  return createPortal(
    <div className={`du-drawer${open ? ' is-open' : ''}`} aria-hidden={!open}>
      <button type="button" className="du-drawer__backdrop" aria-label="Close menu" tabIndex={-1} onClick={onClose} />
      <div className="du-drawer__panel" role="dialog" aria-modal="true" aria-label="Menu">
        <ul className="du-drawer__list">
          {navigation.items.map((item) => {
            if (item.groups) {
              return sub(item.label, item.label, item.url,
                item.groups.map((group) => sub(`${item.label}/${group.label}`, group.label, group.url, group.links.map(leaf), 1)),
                0)
            }
            if (item.links) return sub(item.label, item.label, item.url, item.links.map(leaf), 0)
            return leaf(item)
          })}
        </ul>
        <Button to={navigation.cta?.url || '/contact-us/'} className="du-drawer__cta">
          {navigation.cta?.label || 'Contact Us'}
        </Button>
      </div>
    </div>,
    document.body,
  )
}

export default function Header() {
  const { navigation, site } = useContent()
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`du-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="du-header__inner">
        <Link to="/" className="du-header__logo" aria-label={`${site.name} home`}>
          <img src={site.logo} alt={site.name} width="137" height="56" />
        </Link>
        <DesktopNav activePath={normalizePath(pathname)} />
        <div className="du-header__actions">
          <Button to={navigation.cta?.url || '/contact-us/'} size="sm" className="du-header__cta">
            {navigation.cta?.label || 'Contact Us'}
          </Button>
          <button
            type="button"
            className="du-header__burger"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>
      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </header>
  )
}
