import { Button, Card, Container, Grid, Prose, Section, SectionHeading } from '../components/ui'
import { useContent } from '../content'
import { formatDate } from '../lib/format'
import useDocument from '../lib/useDocument'
import useDocumentTitle from '../lib/useDocumentTitle'
import './PostPage.css'

export default function PostPage({ doc }) {
  const { posts } = useContent()
  const { data: html, error } = useDocument(doc)
  useDocumentTitle(doc.seoTitle || doc.title, doc.seoDescription || doc.description, {
    canonical: doc.canonicalUrl,
    image: doc.ogImage || doc.image,
    indexable: doc.indexable,
  })
  const index = posts.findIndex((p) => p.path === doc.path)
  const more = posts.filter((p) => p.path !== doc.path).slice(Math.max(0, index - 1), Math.max(0, index - 1) + 3)

  return (
    <article className="du-post">
      <header className="du-post__header">
        <Container narrow>
          <Button to="/blog/" variant="ghost" size="sm" icon="fa-solid fa-arrow-left">
            All articles
          </Button>
          <time dateTime={doc.date}>{formatDate(doc.date)}</time>
          <h1>{doc.title}</h1>
        </Container>
      </header>
      {doc.image && (
        <Container>
          <img className="du-post__cover" src={doc.image} alt="" />
        </Container>
      )}
      <Section narrow compact>
        {error ? <p role="alert">This article could not be loaded. Please try again.</p> : html ? <Prose html={html} /> : <div className="du-loading" aria-busy="true" />}
      </Section>
      <Section tone="cream">
        <SectionHeading eyebrow="Keep reading" title="More from the blog" align="center" />
        <Grid min={300}>
          {more.map((post) => (
            <Card key={post.path} to={post.path} image={post.image} eyebrow={formatDate(post.date)} title={post.title}>
              <p className="du-clamp-3">{post.description}</p>
            </Card>
          ))}
        </Grid>
      </Section>
    </article>
  )
}
