import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import site from '../lib/site'

const isExternal = (url) => /^https?:\/\//i.test(url)

function MenuLink({ item, onClick }) {
  if (isExternal(item.url)) {
    return (
      <a href={item.url} target="_blank" rel="noopener noreferrer" onClick={onClick}>
        {item.title}
      </a>
    )
  }
  const [path, hash] = item.url.split('#')
  return (
    <NavLink to={{ pathname: path || '/', hash: hash ? `#${hash}` : '' }} end onClick={onClick}>
      {item.title}
    </NavLink>
  )
}

function MenuItem({ item, depth, openIds, toggle, close }) {
  const hasChildren = item.children.length > 0
  const open = openIds.has(item.id)
  return (
    <li className={`du-menu-item depth-${depth}${hasChildren ? ' has-children' : ''}${open ? ' open' : ''}`}>
      <div className="du-menu-row">
        <MenuLink item={item} onClick={close} />
        {hasChildren && (
          <button
            type="button"
            className="du-submenu-toggle"
            aria-label={`Toggle ${item.title} submenu`}
            aria-expanded={open}
            onClick={() => toggle(item.id)}
          >
            <i className="fa-solid fa-chevron-down" aria-hidden="true" />
          </button>
        )}
      </div>
      {hasChildren && (
        <ul className="du-submenu">
          {item.children.map((child) => (
            <MenuItem key={child.id} item={child} depth={depth + 1} openIds={openIds} toggle={toggle} close={close} />
          ))}
        </ul>
      )}
    </li>
  )
}

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openIds, setOpenIds] = useState(() => new Set())

  const toggle = (id) =>
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const close = () => setMobileOpen(false)

  return (
    <header className="du-header">
      <div className="du-header-inner">
        <Link to="/" className="du-logo" aria-label={`${site.name} home`}>
          <img src={site.logo} alt={site.name} />
        </Link>
        <button
          type="button"
          className="du-menu-toggle"
          aria-label="Toggle navigation"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
        <nav className={`du-nav${mobileOpen ? ' open' : ''}`} aria-label="Main">
          <ul className="du-menu">
            {site.menu.map((item) => (
              <MenuItem key={item.id} item={item} depth={0} openIds={openIds} toggle={toggle} close={close} />
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}
