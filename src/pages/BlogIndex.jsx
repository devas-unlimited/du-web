import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import site, { formatDate, posts } from '../lib/site'

const PAGE_SIZE = 12

export default function BlogIndex() {
  const [visible, setVisible] = useState(PAGE_SIZE)

  useEffect(() => {
    document.title = `Blog – ${site.name}`
  }, [])

  return (
    <section className="du-blog">
      <header className="du-blog-header">
        <h1>Blog</h1>
        <p>Insights, reflections and guidance from {site.name}.</p>
      </header>
      <div className="du-blog-grid">
        {posts.slice(0, visible).map((post) => (
          <Link key={post.id} to={post.path} className="du-blog-card">
            {post.thumb ? <img src={post.thumb} alt="" loading="lazy" /> : <div className="du-blog-card-noimg" />}
            <div className="du-blog-card-body">
              <time dateTime={post.date}>{formatDate(post.date)}</time>
              <h2>{post.title}</h2>
              <p>{post.excerpt}</p>
            </div>
          </Link>
        ))}
      </div>
      {visible < posts.length && (
        <div className="du-blog-more">
          <button type="button" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
            Load more
          </button>
        </div>
      )}
    </section>
  )
}
