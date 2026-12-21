import legacy from '../data/site.json'
import { normalizePath } from './paths'

/** Pages still rendered from the WordPress HTML export until they are migrated to content/. */
const legacyByPath = new Map(legacy.entries.map((entry) => [normalizePath(entry.path), entry]))

export const findLegacyEntry = (pathname) => {
  const path = normalizePath(pathname)
  return legacyByPath.get(normalizePath(legacy.aliases[path] ?? path))
}

export const posts = legacy.entries
  .filter((entry) => entry.type === 'post')
  .sort((a, b) => b.date.localeCompare(a.date))

export const PLACEHOLDER_HOSTS = /(^|\.)(rzp\.io|razorpay\.com|paypal\.com|bookmyshow\.com)$/i
export const PLACEHOLDER_PATHS = /^\/(cart|checkout|my-account|wp-login\.php|wp-admin|log-in|register|account|profile|password-reset)(\/|$)/i

export const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
