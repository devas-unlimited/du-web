import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import sharp from 'sharp'
import { CONTENT_DIR, LEGACY_DIR, ROOT } from './lib.mjs'

const PUBLIC = join(ROOT, 'public')
const UPLOADS = 'wp-content/uploads'
const REF = /\/wp-content\/uploads\/[^\s"'()<>\]]+/g
const ASSET = /\.(?:jpe?g|png|webp|gif|avif|svg|mp3|mp4|pdf)$/i
const RASTER = /\.(?:jpe?g|png)$/i
const MAX_WIDTH = 1920

const walk = (dir) =>
  existsSync(dir) ? readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)])) : []

const textFiles = () => [...walk(CONTENT_DIR), ...walk(join(ROOT, 'src'))].filter((f) => /\.(md|ya?ml|json|jsx?|css)$/.test(f))

const references = () => {
  const refs = new Map()
  for (const file of textFiles()) {
    for (const [raw] of readFileSync(file, 'utf8').matchAll(REF)) {
      const trimmed = raw.replace(/[.,;:]+$/, '')
      const path = decodeURIComponent(trimmed).replace(/^\//, '')
      if (ASSET.test(path)) refs.set(path, [...(refs.get(path) ?? []), trimmed])
    }
  }
  return refs
}

/** JPEG/PNG uploads become resized WebP files; returns the new public path. */
const optimise = async (rel) => {
  const source = join(LEGACY_DIR, rel)
  let target = rel.replace(RASTER, '.webp')
  if (existsSync(join(LEGACY_DIR, target))) target = `${rel}.webp`
  const dst = join(PUBLIC, target)
  if (!existsSync(dst)) {
    mkdirSync(dirname(dst), { recursive: true })
    await sharp(source).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality: 80 }).toFile(dst)
  }
  return target
}

/**
 * Ships exactly the uploads referenced by content/ and src/: JPEG/PNG are converted to WebP
 * (references are rewritten), other files are copied as-is, and unreferenced files are pruned.
 */
export default async function syncAssets() {
  const changed = []
  const renames = new Map()
  for (const [rel, raws] of references()) {
    if (existsSync(join(PUBLIC, rel))) continue
    if (!existsSync(join(LEGACY_DIR, rel))) continue
    if (RASTER.test(rel)) {
      const target = await optimise(rel)
      for (const raw of raws) renames.set(raw, `/${target}`)
      changed.push(join(PUBLIC, target))
    } else {
      mkdirSync(dirname(join(PUBLIC, rel)), { recursive: true })
      copyFileSync(join(LEGACY_DIR, rel), join(PUBLIC, rel))
      changed.push(join(PUBLIC, rel))
    }
  }
  if (renames.size) {
    const pattern = new RegExp([...renames.keys()].sort((a, b) => b.length - a.length).map((r) => r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g')
    for (const file of textFiles()) {
      const src = readFileSync(file, 'utf8')
      const out = src.replace(pattern, (m) => renames.get(m))
      if (out !== src) writeFileSync(file, out)
    }
  }
  const referenced = new Set(references().keys())
  for (const file of walk(join(PUBLIC, UPLOADS))) {
    if (!referenced.has(relative(PUBLIC, file))) {
      rmSync(file)
      changed.push(`${relative(ROOT, file)} (removed)`)
    }
  }
  const missing = [...referenced].filter((rel) => !existsSync(join(PUBLIC, rel)))
  if (missing.length) console.warn(`missing uploads:\n  ${missing.join('\n  ')}`)
  return changed
}
