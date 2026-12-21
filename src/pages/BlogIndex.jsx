import { useState } from 'react'
import { Button, Card, Grid, PageHero, Section } from '../components/ui'
import { site } from '../content'
import { formatDate, posts } from '../lib/site'
import useDocumentTitle from '../lib/useDocumentTitle'

const PAGE_SIZE = 12

export default function BlogIndex() {
  const [visible, setVisible] = useState(PAGE_SIZE)
  useDocumentTitle('Blog', `Insights, reflections and guidance from ${site.name}.`)

  return (
    <>
      <PageHero size="sm" eyebrow="Journal" title="Blog" lead={`Insights, reflections and guidance from ${site.name}.`} />
      <Section>
        <Grid min={300}>
          {posts.slice(0, visible).map((post) => (
            <Card key={post.id} to={post.path} image={post.thumb} eyebrow={formatDate(post.date)} title={post.title}>
              <p className="du-clamp-3">{post.excerpt}</p>
            </Card>
          ))}
        </Grid>
        {visible < posts.length && (
          <div style={{ textAlign: 'center', marginTop: 48 }}>
            <Button variant="outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              Load more articles
            </Button>
          </div>
        )}
      </Section>
    </>
  )
}
