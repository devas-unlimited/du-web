import { excerpt, legacyEntry, legacyHtml, toMarkdown, writeMarkdown } from './lib.mjs'

const LEGAL_PAGES = [
  { id: 3, slug: 'privacy-policy', title: 'Privacy Policy' },
  { id: 77746, slug: 'terms-conditions', title: 'Terms & Conditions' },
  { id: 78282, slug: 'return-refund-policy', title: 'Return & Refund Policy' },
  { id: 78291, slug: 'cancellation-policy', title: 'Cancellation Policy' },
]

export default function extractLegal() {
  return LEGAL_PAGES.map(({ id, slug, title }) => {
    const entry = legacyEntry(id)
    let body = toMarkdown(legacyHtml(id))
    // The first heading repeats the page title on some pages.
    body = body.replace(new RegExp(`^##+ ${title.replace(/[&]/g, '(&|and)')}\\s*\\n+`, 'i'), '')
    return writeMarkdown(`pages/${slug}.md`, {
      title,
      path: entry.path,
      layout: 'legal',
      description: excerpt(body),
    }, body)
  })
}
