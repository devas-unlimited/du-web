import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import site from '../lib/site'

export default function NotFound() {
  useEffect(() => {
    document.title = `Page not found – ${site.name}`
  }, [])

  return (
    <section className="du-simple-page">
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist or has moved.</p>
      <Link to="/" className="du-btn">
        Back to home
      </Link>
    </section>
  )
}
