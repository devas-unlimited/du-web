import site from '../data/site.json'

export const normalizePath = (pathname) => {
  let path = pathname
  try {
    path = decodeURIComponent(pathname)
  } catch {
    // keep raw path when it is not valid URI encoding
  }
  path = path.toLowerCase()
  if (!path.endsWith('/')) path += '/'
  return path
}

const byPath = new Map(site.entries.map((entry) => [normalizePath(entry.path), entry]))

export const findEntry = (pathname) => {
  const path = normalizePath(pathname)
  return byPath.get(normalizePath(site.aliases[path] ?? path))
}

export const posts = site.entries
  .filter((entry) => entry.type === 'post')
  .sort((a, b) => b.date.localeCompare(a.date))

export const PLACEHOLDER_HOSTS = /(^|\.)(rzp\.io|razorpay\.com|paypal\.com|bookmyshow\.com)$/i
export const PLACEHOLDER_PATHS = /^\/(cart|checkout|my-account|wp-login\.php|wp-admin|log-in|register|account|profile|password-reset)(\/|$)/i

export const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

export default site
