import { Link } from 'react-router-dom'

export default function Placeholder({ title }) {
  return (
    <section className="du-simple-page">
      <h1>{title}</h1>
      <p>This feature is not available in the static version of the site yet.</p>
      <Link to="/" className="du-btn">
        Back to home
      </Link>
    </section>
  )
}
