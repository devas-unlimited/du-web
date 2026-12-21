import { Button, PageHero } from '../components/ui'
import useDocumentTitle from '../lib/useDocumentTitle'

export default function NotFound() {
  useDocumentTitle('Page not found')
  return (
    <PageHero
      eyebrow="404"
      title="This page could not be found"
      lead="The page you are looking for does not exist or has moved."
      actions={
        <>
          <Button to="/">Back to home</Button>
          <Button to="/services/" variant="outline">
            Explore offerings
          </Button>
        </>
      }
    />
  )
}
