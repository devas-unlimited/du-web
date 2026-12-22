import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Footer from './Footer'
import Header from './Header'
import { useContent } from '../content'
import { Button } from './ui'
import './Layout.css'

/** Payment providers and account/cart flows that are not available on the site yet. */
const PLACEHOLDER_HOSTS = /(^|\.)(rzp\.io|razorpay\.com|paypal\.com|bookmyshow\.com)$/i
const PLACEHOLDER_PATHS = /^\/(cart|checkout|my-account|wp-login\.php|wp-admin)(\/|$)/i
const FILE_EXT = /\.(pdf|png|jpe?g|gif|webp|svg|mp3|mp4|zip|docx?|xlsx?)$/i

const MESSAGES = {
  payment: 'Payments and checkout are not available on the website yet. Please contact us to register.',
  form: 'Online forms are not available yet. Please contact us by phone, email or WhatsApp.',
  account: 'Login and account features are not available on the website yet.',
}

export default function Layout() {
  const navigate = useNavigate()
  const { pathname, hash } = useLocation()
  const [notice, setNotice] = useState(null)
  const { degraded } = useContent()

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  useEffect(() => {
    const anchorOf = (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
      const anchor = event.target.closest?.('a[href]')
      return anchor && !anchor.hasAttribute('download') ? anchor : null
    }
    // Capture phase, so it also wins over router <Link>s: features that are not live yet show a notice.
    const onPlaceholderClick = (event) => {
      const anchor = anchorOf(event)
      if (!anchor) return
      const url = new URL(anchor.href, window.location.href)
      const kind =
        PLACEHOLDER_HOSTS.test(url.hostname) || url.searchParams.has('add-to-cart')
          ? 'payment'
          : url.origin === window.location.origin && PLACEHOLDER_PATHS.test(url.pathname)
            ? /cart|checkout/.test(url.pathname) ? 'payment' : 'account'
            : null
      if (!kind) return
      event.preventDefault()
      event.stopPropagation()
      setNotice(kind)
    }
    // Plain anchors inside content HTML (Markdown bodies) navigate client-side.
    const onContentClick = (event) => {
      const anchor = anchorOf(event)
      if (!anchor || event.defaultPrevented) return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin || anchor.target === '_blank' || FILE_EXT.test(url.pathname)) return
      if (url.pathname.startsWith('/wp-content/') || url.pathname.startsWith('/vendor/')) return
      if (url.pathname === window.location.pathname && url.hash) return
      event.preventDefault()
      navigate(url.pathname + url.search + url.hash)
    }
    const onSubmit = (event) => {
      event.preventDefault()
      setNotice('form')
    }
    document.addEventListener('click', onPlaceholderClick, true)
    document.addEventListener('click', onContentClick)
    document.addEventListener('submit', onSubmit, true)
    return () => {
      document.removeEventListener('click', onPlaceholderClick, true)
      document.removeEventListener('click', onContentClick)
      document.removeEventListener('submit', onSubmit, true)
    }
  }, [navigate])

  return (
    <div className="du-site">
      <Header key={pathname} />
      {degraded && (
        <p className="du-status" role="status">
          Live content is temporarily unavailable. This page is showing the last saved copy.
        </p>
      )}
      <main className="du-main">
        <Outlet />
      </main>
      <Footer />
      {notice && (
        <div className="du-modal" role="dialog" aria-modal="true" aria-labelledby="du-modal-title" onClick={() => setNotice(null)}>
          <div className="du-modal__box" onClick={(e) => e.stopPropagation()}>
            <h3 id="du-modal-title">Coming soon</h3>
            <p>{MESSAGES[notice]}</p>
            <div className="du-modal__actions">
              <Button to="/contact-us/" variant="outline" onClick={() => setNotice(null)}>
                Contact us
              </Button>
              <Button onClick={() => setNotice(null)}>OK</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
