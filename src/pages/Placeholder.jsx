import { Button, PageHero } from '../components/ui'
import useDocumentTitle from '../lib/useDocumentTitle'

export default function Placeholder({ title }) {
  useDocumentTitle(title)
  return (
    <PageHero
      eyebrow="Coming soon"
      title={title}
      lead="This feature is not available on the website yet."
      actions={<Button to="/">Back to home</Button>}
    />
  )
}
