import { Link } from 'react-router-dom'
import { useContent } from '../content'
import { Button, Container, SmartLink } from './ui'
import './Footer.css'

const YEAR = new Date().getFullYear()

export default function Footer() {
  const { site } = useContent()
  const { contact, footer, social } = site

  return (
    <footer className="du-footer">
      <div className="du-footer__newsletter">
        <Container>
          <div className="du-footer__newsletter-inner">
            <div>
              <h2>Stay connected to the journey</h2>
              <p>Receive news about upcoming retreats, events and new offerings.</p>
            </div>
            <form className="du-footer__form" onSubmit={(event) => event.preventDefault()}>
              <label htmlFor="du-newsletter-email" className="du-visually-hidden">
                Email address
              </label>
              <input id="du-newsletter-email" type="email" name="email" placeholder="Your email address" required />
              <Button type="submit" variant="secondary">
                Subscribe
              </Button>
            </form>
          </div>
        </Container>
      </div>

      <Container>
        <div className="du-footer__grid">
          <div className="du-footer__brand">
            <Link to="/" aria-label={`${site.name} home`}>
              <img src={site.logo} alt={site.name} width="137" height="56" loading="lazy" />
            </Link>
            <p className="du-footer__motto">{site.motto}</p>
            <p>{site.description}</p>
            <div className="du-footer__social">
              {social.map((item) => (
                <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer" aria-label={item.label}>
                  <i className={item.icon} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {footer.columns.map((column) => (
            <nav key={column.title} className="du-footer__col" aria-label={column.title}>
              <h3>{column.title}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link.url}>
                    <SmartLink to={link.url}>{link.label}</SmartLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="du-footer__col du-footer__contact">
            <h3>Get in touch</h3>
            <ul>
              <li>
                <i className="fa-solid fa-location-dot" aria-hidden="true" />
                <a href={contact.mapUrl} target="_blank" rel="noopener noreferrer">
                  {contact.address.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </a>
              </li>
              <li>
                <i className="fa-solid fa-phone" aria-hidden="true" />
                <a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a>
              </li>
              <li>
                <i className="fa-regular fa-envelope" aria-hidden="true" />
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </li>
              <li>
                <i className="fa-brands fa-whatsapp" aria-hidden="true" />
                <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer">
                  Chat on WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="du-footer__bottom">
          <span>
            © {YEAR} {site.name}. All rights reserved.
          </span>
          <nav aria-label="Legal">
            {footer.legal.map((link) => (
              <SmartLink key={link.url} to={link.url}>
                {link.label}
              </SmartLink>
            ))}
          </nav>
        </div>
      </Container>
    </footer>
  )
}
