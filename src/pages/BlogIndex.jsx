import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Card, Grid, Section } from '../components/ui'
import { fetchPosts } from '../content/queries'
import { formatDate } from '../lib/format'
import useQuery from '../lib/useQuery'
import { QueryStatus } from './ListingPage'

const PAGE_SIZE = 12

export default function BlogIndex() {
  const [params, setParams] = useSearchParams()
  const requested = Number(params.get('page'))
  const page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1
  const load = useCallback(() => fetchPosts({ offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE }), [page])
  const result = useQuery(page, load)
  if (!result.data) return <QueryStatus result={result} />
  const { posts, total } = result.data
  function go(next) {
    setParams({ page: String(next) })
    window.scrollTo(0, 0)
  }
  return (
    <Section>
      {!posts.length && <p role="status">No articles on this page.</p>}
        <Grid min={300}>
          {posts.map((post) => (
            <Card key={post.path} to={post.path} image={post.image} eyebrow={formatDate(post.date)} title={post.title}>
              <p className="du-clamp-3">{post.description}</p>
            </Card>
          ))}
        </Grid>
      <nav className="du-actions is-center" aria-label="Article pages" style={{ marginTop: 48 }}>
        {page > 1 && <Button variant="outline" onClick={() => go(page - 1)}>Previous</Button>}
        {page * PAGE_SIZE < total && <Button variant="outline" onClick={() => go(page + 1)}>Next</Button>}
      </nav>
    </Section>
  )
}
