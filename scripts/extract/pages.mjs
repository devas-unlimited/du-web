import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'
import { stringify } from 'yaml'
import { extractBlocks } from './blocks.mjs'
import { CONTENT_DIR, excerpt, LEGACY_DIR, legacyEntries, legacyHtml, writeFileEnsured } from './lib.mjs'

/** Paths with their own React page or Markdown source. */
export const CUSTOM_PATHS = new Set(['/services/', '/blog/', '/shop_us/'])
export const LEGAL_PATHS = new Set(['/privacy-policy/', '/terms-conditions/', '/return-refund-policy/', '/cancellation-policy/'])
/** Internal test pages that are not migrated (they 404 on the new site). */
export const DROPPED_PATHS = new Set(['/temp-gc/', '/testing-page/'])
/** Payment / registration / account flows that become "coming soon" placeholders. */
export const PLACEHOLDER_KINDS = {
  '/payment_successful/': 'payment',
  '/elementor-80553/': 'payment',
  '/qr_verification/': 'form',
  '/fluentform_registration/': 'form',
  '/golden-age-within-how-to-thrive-when-the-worlds-off-its-meds-registration/': 'form',
}

export const isRecordingForm = (path) => /_formpage(-\d+)?\/$/.test(path)
export const isRecording = (path) => isRecordingForm(path) || /-video(-\d+)?\/$/.test(path) || path === '/self-love-bootcamp-l1-c5/'

const navigation = JSON.parse(readFileSync(join(CONTENT_DIR, 'navigation.json'), 'utf8'))
const categoryByPath = new Map(
  navigation.items.flatMap((item) => (item.groups ?? []).flatMap((g) => g.links.map((l) => [l.url, g.label]))),
)

/** Local images missing from the WordPress backup would 404 once the old site is gone. */
const exists = (src) => !src?.startsWith('/') || existsSync(join(LEGACY_DIR, decodeURIComponent(src.split('?')[0])))
const dropMissingImages = (value) => {
  if (Array.isArray(value)) return value.filter((v) => typeof v !== 'string' || !/^\/wp-content\//.test(v) || exists(v)).map(dropMissingImages)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k, v]) => !(k === 'image' && !exists(v)))
        .map(([k, v]) => [k, dropMissingImages(v)])
        .filter(([, v]) => !(Array.isArray(v) && !v.length)),
    )
  }
  return value
}

/** WordPress titles that were never meant for display. */
const TITLE_OVERRIDES = {
  '/events-page/': 'Events',
  '/shop_us/': 'Shop',
  '/whats-new/': "What's New",
  '/app-installation-guidelines/': 'Download the App',
}

const displayTitle = (path, title) =>
  TITLE_OVERRIDES[path] ?? (title === title.toLowerCase() ? title.replace(/\b\w/g, (c) => c.toUpperCase()) : title)

/** Cards that legacy pages rendered client-side from a JS data array (e.g. `var RETREATS = [...]`). */
const scriptData = (html, name) => {
  const match = html.match(new RegExp(`(?:var|let|const)\\s+${name}\\s*=\\s*(\\[[\\s\\S]*?\\]);`))
  return match ? vm.runInNewContext(match[1]) : null
}

const SCRIPT_CARDS = {
  '/events-page/': (html, sections) => {
    const retreats = scriptData(html, 'RETREATS')
    const target = sections.find((s) => /past retreats/i.test(s.title || ''))
    if (retreats && target)
      target.cards = retreats.map((r) =>
        Object.fromEntries(Object.entries({ title: r.title, eyebrow: [r.place, r.year].filter(Boolean).join(' · '), image: r.img, url: r.video, cta: r.video ? 'Watch the video' : undefined }).filter(([, v]) => v)),
      )
  },
}

const slugOf = (path) => path.replace(/^\/|\/$/g, '') || 'home'

const plain = (md = '') => excerpt(md, 160)

const writeYaml = (relativePath, data) => {
  const file = join(CONTENT_DIR, relativePath)
  writeFileEnsured(file, stringify(data, { lineWidth: 0 }))
  return file
}

const reset = (dir) => {
  const full = join(CONTENT_DIR, dir)
  if (existsSync(full)) for (const f of readdirSync(full)) if (f.endsWith('.yaml')) rmSync(join(full, f))
}

export default function extractPages() {
  reset('pages')
  reset('services')
  const files = []
  for (const entry of legacyEntries) {
    const { path } = entry
    if (entry.type !== 'page' || entry.placeholder || isRecording(path) || CUSTOM_PATHS.has(path) || LEGAL_PATHS.has(path) || DROPPED_PATHS.has(path) || PLACEHOLDER_KINDS[path]) continue
    const html = legacyHtml(entry.id)
    const service = html.includes('du-service-page')
    const { hero = {}, sections = [] } = dropMissingImages(extractBlocks(html))
    const kept = service ? sections.filter((s) => !/other .*services/i.test(s.title || '')) : sections
    SCRIPT_CARDS[path]?.(html, kept)
    const title = displayTitle(path, service || !hero.title ? entry.title : hero.title)
    const doc = Object.fromEntries(Object.entries({
      title,
      path,
      layout: service ? 'service' : path === '/' ? 'home' : 'page',
      description: plain(hero.lead || kept.find((s) => s.body)?.body || ''),
      image: hero.image || kept.find((s) => s.image)?.image || kept.find((s) => s.gallery)?.gallery[0] || kept.find((s) => s.cards?.[0]?.image)?.cards[0].image,
      category: categoryByPath.get(path),
      hero: { ...hero, title: hero.title || title },
      sections: kept,
    }).filter(([, v]) => v !== undefined))
    files.push(writeYaml(`${service ? 'services' : 'pages'}/${slugOf(path)}.yaml`, doc))
  }
  return files
}
