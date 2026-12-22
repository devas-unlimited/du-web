/** Public catalogue only. Never put playback URLs, entitlements, or customer records in here. */
export const PUBLIC_CACHE_KEY = 'du.public.v2'
export const PUBLIC_CACHE_TTL = 10 * 60 * 1000

/**
 * A matching version inside the TTL is fresh.
 * A newer published version, or an expired copy, must be refetched.
 * When the version check itself fails, the last public copy may be shown.
 */
export function cacheDecision({ stored, version, now, ttl = PUBLIC_CACHE_TTL, versionKnown }) {
  if (!versionKnown) return stored ? 'offline' : 'miss'
  if (!stored || stored.version !== version || now - stored.savedAt > ttl) return 'refresh'
  return 'fresh'
}

export function readPublicCache(storage = globalThis.sessionStorage) {
  try {
    const parsed = JSON.parse(storage.getItem(PUBLIC_CACHE_KEY) || 'null')
    if (!parsed || parsed.kind !== 'public' || !Array.isArray(parsed.documents)) return null
    return parsed
  } catch {
    return null
  }
}

export function writePublicCache(storage, payload, version) {
  const documents = payload.documents.map(({ video_url, access_note, ...doc }) => {
    void video_url
    void access_note
    return doc
  })
  const restricted = (payload.restricted ?? []).map(({ path, title, kind, sort_order, access_note }) => ({
    path,
    title,
    kind,
    sort_order,
    access_note: access_note ?? null,
  }))
  storage.setItem(
    PUBLIC_CACHE_KEY,
    JSON.stringify({
      kind: 'public',
      version,
      savedAt: Date.now(),
      site: payload.site ?? null,
      navigation: payload.navigation ?? null,
      documents,
      restricted,
      redirects: payload.redirects ?? [],
    }),
  )
}
