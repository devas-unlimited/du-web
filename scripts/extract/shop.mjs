import domino from '@mixmark-io/domino'
import { join } from 'node:path'
import { stringify } from 'yaml'
import { extractBlocks } from './blocks.mjs'
import { CONTENT_DIR, legacyEntries, legacyHtml, toMarkdown, writeFileEnsured } from './lib.mjs'

const text = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
const $$ = (el, sel) => Array.from(el.querySelectorAll(sel))

/** The recordings store (/shop_us/): categories and products become structured data for the Shop page. */
export default function extractShop() {
  const entry = legacyEntries.find((e) => e.path === '/shop_us/')
  const html = legacyHtml(entry.id)
  const doc = domino.createDocument(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ''))
  const { hero = {} } = extractBlocks(html)

  const categories = $$(doc, 'select option[data-label]')
    .map((o) => ({ label: text(o).replace(/&amp;/g, '&'), description: o.getAttribute('data-subline') || undefined }))
    .filter((c) => c.label && !/^all/i.test(c.label))

  const products = $$(doc, 'article.sp-card').map((card) => {
    const buy = card.querySelector('[data-india-price], [data-intl-price]')
    const details = card.querySelector('.sp-more')
    for (const el of $$(details ?? card, '.sp-detail-heading, .sp-access')) el.remove()
    const product = {
      id: buy?.getAttribute('data-product') || undefined,
      title: text(card.querySelector('.sp-card-title')),
      category: card.getAttribute('data-category')?.replace(/&amp;/g, '&'),
      duration: text(card.querySelector('.sp-chip-dur')) || undefined,
      format: text(card.querySelector('.sp-chip-fmt')) || undefined,
      summary: text(card.querySelector('.sp-card-summary')) || undefined,
      details: details ? toMarkdown(details.innerHTML) || undefined : undefined,
      price: {
        india: buy?.getAttribute('data-india-price') || undefined,
        international: buy?.getAttribute('data-intl-price') || undefined,
      },
    }
    return JSON.parse(JSON.stringify(product))
  })

  const data = {
    title: 'Shop',
    path: entry.path,
    layout: 'shop',
    description: 'Recordings of workshops, sadhanas and guided practices from Devas Unlimited — lifetime access on any device.',
    hero: JSON.parse(JSON.stringify({ eyebrow: hero.eyebrow, title: hero.title || 'Recordings Library', subtitle: hero.subtitle, lead: hero.lead })),
    categories,
    products,
  }
  const file = join(CONTENT_DIR, 'shop.yaml')
  writeFileEnsured(file, stringify(data, { lineWidth: 0 }))
  return [file]
}
