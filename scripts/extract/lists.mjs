import { join } from 'node:path'
import { stringify } from 'yaml'
import { CONTENT_DIR, legacyEntries, writeFileEnsured } from './lib.mjs'
import { isRecording, isRecordingForm, PLACEHOLDER_KINDS } from './pages.mjs'

const cleanTitle = (title) =>
  title
    .replace(/[_-]?formpage(-\d+)?/gi, '')
    .replace(/\bvideo\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/[\s:–-]+$/, '')
    .trim()

/** Gated event recordings and payment/registration flows: rendered as "coming soon" placeholders. */
export default function extractLists() {
  const recordings = legacyEntries
    .filter((e) => e.type === 'page' && isRecording(e.path))
    .map((e) => ({ title: cleanTitle(e.title), path: e.path, kind: isRecordingForm(e.path) ? 'access' : 'recording' }))
    .sort((a, b) => a.path.localeCompare(b.path))
  const placeholders = legacyEntries
    .filter((e) => e.type === 'page' && (e.placeholder || PLACEHOLDER_KINDS[e.path]))
    .map((e) => ({
      title: e.title.replace(/[_-]/g, ' ').replace(/\b\w/, (c) => c.toUpperCase()),
      path: e.path,
      kind: PLACEHOLDER_KINDS[e.path] || (/cart|checkout|shop/.test(e.path) ? 'payment' : 'account'),
    }))
  const file = join(CONTENT_DIR, 'restricted.yaml')
  writeFileEnsured(file, stringify({ recordings, placeholders }, { lineWidth: 0 }))
  return [file]
}
