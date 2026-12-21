import { useEffect, useRef, useState } from 'react'

const cache = new Map()
const loadedScripts = new Set()
const DEFERRED_EVENTS = new Set(['DOMContentLoaded', 'load'])

const fetchContent = (name) => {
  if (!cache.has(name)) {
    const request = fetch(`/content/${name}.html`).then((res) => {
      if (!res.ok) throw new Error(`Failed to load content ${name}`)
      return res.text()
    })
    request.catch(() => cache.delete(name))
    cache.set(name, request)
  }
  return cache.get(name)
}

/*
 * WordPress HTML widgets expect a full page load per page. In an SPA their timers and
 * window/document listeners would outlive the page, so everything they register while
 * an owner is active (including from inside their own timer callbacks) is tracked and
 * disposed when the content unmounts.
 */
let currentOwner = null

const runAs = (owner, fn, self, args) => {
  const previous = currentOwner
  currentOwner = owner
  try {
    return fn.apply(self, args)
  } finally {
    currentOwner = previous
  }
}

const native = {
  setTimeout: window.setTimeout.bind(window),
  setInterval: window.setInterval.bind(window),
  docAdd: document.addEventListener,
  winAdd: window.addEventListener,
}

const trackTimer = (create, kind) =>
  function (handler, delay, ...rest) {
    const owner = currentOwner
    if (!owner || typeof handler !== 'function') return create(handler, delay, ...rest)
    const id = create(function (...args) {
      if (!owner.disposed) return runAs(owner, handler, this, args)
    }, delay, ...rest)
    owner[kind].add(id)
    return id
  }

const trackListener = (target, add) =>
  function (type, listener, options) {
    const owner = currentOwner
    if (!owner || this !== target || typeof listener !== 'function') return add.call(this, type, listener, options)
    if (DEFERRED_EVENTS.has(type)) {
      native.setTimeout(() => !owner.disposed && runAs(owner, listener, target, [new Event(type)]), 0)
      return undefined
    }
    owner.listeners.push([target, type, listener, options])
    return add.call(this, type, listener, options)
  }

window.setTimeout = trackTimer(native.setTimeout, 'timeouts')
window.setInterval = trackTimer(native.setInterval, 'intervals')
document.addEventListener = trackListener(document, native.docAdd)
window.addEventListener = trackListener(window, native.winAdd)

const createOwner = () => ({ disposed: false, timeouts: new Set(), intervals: new Set(), listeners: [] })

const disposeOwner = (owner) => {
  owner.disposed = true
  owner.timeouts.forEach((id) => clearTimeout(id))
  owner.intervals.forEach((id) => clearInterval(id))
  owner.listeners.forEach(([target, type, listener, options]) => target.removeEventListener(type, listener, options))
}

const isClassicScript = (script) => {
  const type = (script.getAttribute('type') || '').trim().toLowerCase()
  return type === '' || type === 'text/javascript' || type === 'application/javascript'
}

const loadExternal = (old) =>
  new Promise((resolve) => {
    if (loadedScripts.has(old.src)) return resolve()
    const script = document.createElement('script')
    for (const { name, value } of old.attributes) script.setAttribute(name, value)
    script.async = false
    script.onload = script.onerror = () => resolve()
    loadedScripts.add(old.src)
    document.head.appendChild(script)
  })

// Inline scripts are wrapped in a block so top-level const/let do not clash when a page is revisited.
const runScripts = async (container, owner) => {
  for (const old of container.querySelectorAll('script')) {
    if (owner.disposed) return
    if (old.src) {
      await loadExternal(old)
      old.remove()
      continue
    }
    const script = document.createElement('script')
    for (const { name, value } of old.attributes) script.setAttribute(name, value)
    script.textContent = isClassicScript(old) ? `{\n${old.textContent}\n}` : old.textContent
    const previousOnload = window.onload
    runAs(owner, () => old.replaceWith(script))
    if (window.onload && window.onload !== previousOnload) {
      const onload = window.onload
      window.onload = previousOnload
      runAs(owner, () => window.setTimeout(() => onload(new Event('load')), 0))
    }
  }
}

export default function HtmlContent({ name, className, onReady }) {
  const ref = useRef(null)
  const [state, setState] = useState({ name: null, error: null })

  useEffect(() => {
    const owner = createOwner()
    const node = ref.current
    fetchContent(name)
      .then(async (html) => {
        if (owner.disposed) return
        node.innerHTML = html
        setState({ name, error: null })
        await runScripts(node, owner)
        if (!owner.disposed) onReady?.()
      })
      .catch((error) => !owner.disposed && setState({ name, error }))
    return () => {
      disposeOwner(owner)
      node.innerHTML = ''
    }
  }, [name, onReady])

  return (
    <>
      {state.error && <p className="du-load-error">Sorry, this content could not be loaded.</p>}
      {!state.error && state.name !== name && <div className="du-loading" aria-busy="true" />}
      <div ref={ref} className={className} />
    </>
  )
}
