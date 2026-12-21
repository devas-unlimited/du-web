import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { PLACEHOLDER_HOSTS, PLACEHOLDER_PATHS } from '../lib/site'
import Footer from './Footer'
import Header from './Header'
import { Button } from './ui'
import './Layout.css'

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

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  useEffect(() => {
    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = event.target.closest?.('a[href]')
      if (!anchor || anchor.hasAttribute('download')) return
      const url = new URL(anchor.href, window.location.href)
      if (PLACEHOLDER_HOSTS.test(url.hostname) || url.searchParams.has('add-to-cart')) {
        event.preventDefault()
        setNotice('payment')
        return
      }
      if (url.origin !== window.location.origin) return
      if (PLACEHOLDER_PATHS.test(url.pathname)) {
        event.preventDefault()
        setNotice(/cart|checkout/.test(url.pathname) ? 'payment' : 'account')
        return
      }
      if (anchor.target === '_blank' || FILE_EXT.test(url.pathname) || url.pathname.startsWith('/wp-content/')) return
      if (url.pathname === window.location.pathname && url.hash) return
      event.preventDefault()
      navigate(url.pathname + url.search + url.hash)
    }
    const onSubmit = (event) => {
      event.preventDefault()
      setNotice('form')
    }
    document.addEventListener('click', onClick)
    document.addEventListener('submit', onSubmit, true)
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('submit', onSubmit, true)
    }
  }, [navigate])

  return (
    <div className="du-site">
      <Header key={pathname} />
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
