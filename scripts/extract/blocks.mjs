import domino from '@mixmark-io/domino'
import { toMarkdown } from './lib.mjs'

/*
 * Turns a legacy WordPress/Elementor page into structured blocks:
 *   { hero, facts, sections: [{ id, eyebrow, title, body, image, gallery, cards, faq, facts, video, actions, form }] }
 * The page is partitioned by its section headings (h2, falling back to h3); each heading's
 * largest ancestor containing no other section heading becomes one section.
 */

const HEADINGS = 'h1, h2, h3, h4, h5, h6'
const IMG_EXT = /\.(jpe?g|png|webp|gif|avif)(\?|$)/i

const $$ = (el, selector) => Array.from(el.querySelectorAll(selector))
const text = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
const isElement = (n) => n?.nodeType === 1

const parse = (html) =>
  domino.createDocument(
    `<body>${html
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|noscript|template)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<svg\b[\s\S]*?<\/svg>/gi, '')}</body>`,
  )

/** Background images declared in <style> rules whose selector mentions "hero" or "banner". */
const cssHeroImages = (doc) => {
  const urls = []
  for (const style of $$(doc, 'style')) {
    for (const [, selector, body] of style.textContent.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/hero|banner/i.test(selector)) continue
      for (const [, url] of body.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) if (IMG_EXT.test(url)) urls.push(url)
    }
  }
  return urls
}

const inlineBackground = (el) => {
  for (const node of [el, ...$$(el, '[style]')]) {
    const m = (node.getAttribute?.('style') || '').match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/)
    if (m && IMG_EXT.test(m[1])) return m[1]
  }
  return undefined
}

const FORM_CONTAINER = 'form, fieldset, [class*="form"], [class*="step"], [class*="register"], [class*="booking"], [id*="form"], [id*="reg"]'
const WIZARD = /reg|form|book|checkout|wizard|step|pay/i
const NOISE = /count|counter|dots|controls|progress|hint|toast|modal|lightbox|overlay/i

const cleanTree = (doc) => {
  // Interactive registration/payment widgets become a single form placeholder.
  for (const field of $$(doc, 'input:not([type="hidden"]), select, textarea')) {
    if (!field.isConnected) continue
    const box = field.closest(FORM_CONTAINER) || field.parentElement
    if (box && !box.matches('body, section, .el-root, .el-con-inner, .el-widget')) box.replaceWith(doc.createElement('du-form'))
  }
  // Widen each placeholder to its whole registration/booking wizard (step headers, summaries...).
  for (const form of $$(doc, 'du-form')) {
    let box = form
    while (box.parentElement && !box.parentElement.matches('body, section, .el-root, .el-con-inner, .el-widget') && WIZARD.test(`${box.parentElement.getAttribute('class') || ''} ${box.parentElement.id}`))
      box = box.parentElement
    if (box !== form) box.replaceWith(form)
  }
  // Step indicators and progress bars that belonged to a (now removed) registration wizard.
  for (const form of $$(doc, 'du-form')) {
    const scope = form.closest('section') || form.parentElement
    for (const el of $$(scope, '[class*="step"], [class*="progress"]')) if (el.isConnected && text(el).length < 160 && !el.querySelector('h1, h2')) el.remove()
  }
  for (const el of $$(doc, '[class], [id]')) {
    if (el.isConnected && (NOISE.test(el.getAttribute('class') || '') || NOISE.test(el.id)) && text(el).length < 200 && !el.querySelector('h1, h2, h3, img'))
      el.remove()
  }
  for (const el of $$(doc, 'style, link, meta, nav, input, select, textarea, label, [aria-hidden="true"], [hidden], .el-spacer, .el-divider'))
    el.remove()
  for (const button of $$(doc, 'button')) {
    if (button.querySelector('img')) button.replaceWith(...Array.from(button.childNodes))
    else button.remove()
  }
  for (const el of $$(doc, '.du-placeholder, form')) el.replaceWith(doc.createElement('du-form'))
  for (const img of $$(doc, 'img')) {
    const src = img.getAttribute('src') || ''
    if (!src || src.startsWith('data:') || /logo|icon|placehold/i.test(src)) img.remove()
  }
}

const headingLevel = (root) => {
  const h1 = $$(root, 'h1')
  for (const tag of ['h2', 'h3']) if ($$(root, tag).length) return tag
  return h1.length ? 'h1' : null
}

/** Group the page into units, one per section heading, keeping stray content attached to the previous unit. */
const partition = (root, tag) => {
  const heads = tag ? $$(root, tag === 'h1' ? 'h1' : `h1, ${tag}`) : []
  if (!heads.length) return [{ nodes: Array.from(root.childNodes) }]
  const count = (el) => $$(el, tag === 'h1' ? 'h1' : `h1, ${tag}`).length
  const units = new Set(
    heads.map((h) => {
      let u = h
      while (u.parentNode && u.parentNode !== root && count(u.parentNode) === 1) u = u.parentNode
      return u
    }),
  )
  const groups = [{ nodes: [] }]
  const visit = (node) => {
    for (const child of Array.from(node.childNodes)) {
      if (units.has(child)) groups.push({ nodes: [child] })
      else if (isElement(child) && [...units].some((u) => child.contains(u))) visit(child)
      else groups.at(-1).nodes.push(child)
    }
  }
  visit(root)
  return groups.filter((g) => g.nodes.some((n) => (isElement(n) ? text(n) || n.querySelector('img, iframe, du-form') || n.matches('img, iframe, du-form') : n.textContent.trim())))
}

const isShortLeaf = (el, max = 70) => {
  if (!isElement(el) || el.matches('p.lead, ul, ol, li, a, img, du-form') || el.querySelector('img, a, ul, ol, p, h1, h2, h3, h4, h5, h6, div'))
    return false
  const t = text(el)
  return t.length > 1 && t.length <= max
}

const takeEyebrow = (wrap, title) => {
  const candidates = $$(wrap, '*').filter(
    (el) => title.compareDocumentPosition(el) & 2 && !el.contains(title) && isShortLeaf(el),
  )
  const el = candidates.at(-1)
  if (!el) return undefined
  const value = text(el)
  el.remove()
  return value
}

const splitTitle = (heading) => {
  const last = Array.from(heading.childNodes).filter((n) => (isElement(n) ? n.tagName !== 'BR' : n.textContent.trim())).at(-1)
  const sub = isElement(last) && last.matches('span, small, em') && text(last) && text(last) !== text(heading) ? last : null
  const subtitle = sub ? text(sub) : undefined
  if (sub) sub.remove()
  $$(heading, 'br').forEach((br) => br.replaceWith(' '))
  return { title: text(heading), subtitle }
}

const absorb = (el) => {
  const html = el.innerHTML
  el.remove()
  return html
}

const iconOf = (el) => {
  const i = el.querySelector('i[class*="fa-"]')
  return i ? i.getAttribute('class').trim() : undefined
}

/** Repeated sibling elements of the same kind, each with a heading-like title: cards. */
const cardTitle = (child) =>
  child.querySelector(HEADINGS) ||
  child.querySelector('[class*="title"], [class*="name"]') ||
  $$(child, 'strong, b').find((b) => text(b).length > 2 && text(b).length < 90 && child.firstElementChild?.contains(b))

const findCardGroups = (wrap) => {
  const groups = []
  for (const parent of $$(wrap, '*')) {
    if (parent.matches('ul, ol, p')) continue
    const kids = Array.from(parent.children).filter((c) => text(c) || c.querySelector('img'))
    if (kids.length < 2 || kids.some((k) => k.matches('h1, h2, h3, h4, h5, h6, p, ul, ol, br'))) continue
    const titled = kids.filter((k) => cardTitle(k))
    if (titled.length >= Math.max(2, kids.length * 0.6) && !kids.some((k) => k.querySelector('h1, h2'))) groups.push(parent)
  }
  // Prefer the innermost repeating group (e.g. a carousel inside a wrapper whose children merely contain it).
  return groups.filter((g) => !groups.some((o) => o !== g && g.contains(o)))
}

const extractCard = (el) => {
  const card = {}
  const images = $$(el, 'img').map((img) => {
    img.remove()
    return img.getAttribute('src')
  })
  if (images.length === 1) card.image = images[0]
  else if (images.length > 1) card.gallery = [...new Set(images)]
  const link = el.tagName === 'A' ? el : $$(el, 'a[href]').length === 1 ? el.querySelector('a[href]') : null
  if (link && link.getAttribute('href') && !link.getAttribute('href').startsWith('#')) {
    card.url = link.getAttribute('href')
    if (link !== el && text(link).length < 40) {
      card.cta = text(link)
      link.remove()
    }
  }
  const title = cardTitle(el)
  if (title) {
    const eyebrow = $$(el, '*').filter((n) => title.compareDocumentPosition(n) & 2 && !n.contains(title) && isShortLeaf(n, 50)).at(-1)
    if (eyebrow) {
      card.eyebrow = text(eyebrow)
      eyebrow.remove()
    }
    card.title = text(title)
    title.remove()
  }
  const icon = iconOf(el)
  if (icon) card.icon = icon
  const body = toMarkdown(el.innerHTML)
  if (body) card.body = body
  return card
}

/** Rows of short label/value pairs (e.g. When / Duration / Price). */
const findFacts = (wrap) => {
  for (const parent of $$(wrap, '*')) {
    if (parent.matches('ul, ol, p, dl > *')) continue
    const kids = Array.from(parent.children)
    if (kids.length < 2 || kids.length > 8) continue
    const ok = kids.every((k) => {
      const t = text(k)
      const label = k.querySelector('small, b, strong, dt, [class*="label"]')
      return t.length > 2 && t.length < 90 && label && text(label) && text(label) !== t && !k.querySelector('h1, h2, h3, img, p + p, ul')
    })
    if (ok) {
      const facts = kids.map((k) => {
        const label = k.querySelector('small, b, strong, dt, [class*="label"]')
        const l = text(label)
        const value = text(k).replace(l, '').replace(/^[\s:–-]+/, '').trim()
        // "<strong>₹2900</strong><small>Within India</small>": the emphasised part is the value.
        const swap = /^[₹$€£\d]/.test(l) && !/^[₹$€£\d]/.test(value)
        return { label: swap ? value : l, value: swap ? l : value, icon: iconOf(k) }
      })
      parent.remove()
      return facts.map((f) => Object.fromEntries(Object.entries(f).filter(([, v]) => v)))
    }
  }
  return undefined
}

const videoUrl = (src) => {
  const yt = src.match(/(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/|v=)([\w-]{11})/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`
  const vimeo = src.match(/player\.vimeo\.com\/video\/(\d+)(?:\?h=(\w+))?/)
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}${vimeo[2] ? `?h=${vimeo[2]}` : ''}`
  return null
}

const BUTTON = /btn|button|cta/i

const compact = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)))

const extractSection = (doc, group, tag) => {
  const wrap = doc.createElement('div')
  for (const node of group.nodes) wrap.appendChild(node.cloneNode(true))
  const block = {}
  block.id = group.nodes.find((n) => isElement(n) && n.id)?.id || wrap.querySelector('section[id], [id]:has(h2)')?.id

  const heading = wrap.querySelector(tag === 'h1' ? 'h1' : `h1, ${tag}`)
  if (heading) {
    block.level = heading.tagName.toLowerCase()
    block.eyebrow = takeEyebrow(wrap, heading)
    Object.assign(block, splitTitle(heading))
    heading.remove()
  }
  block.background = inlineBackground(wrap)

  block.faq = $$(wrap, 'details').map((d) => {
    const summary = d.querySelector('summary')
    const question = text(summary)
    summary?.remove()
    const answer = toMarkdown(absorb(d))
    return compact({ question, answer })
  }).filter((f) => f.question)

  const iframes = $$(wrap, 'iframe')
  block.video = iframes.map((f) => videoUrl(f.getAttribute('src') || '')).find(Boolean)
  block.map = iframes.map((f) => f.getAttribute('src') || '').find((src) => /google\.[a-z.]+\/maps\/embed/.test(src))
  iframes.forEach((f) => f.remove())

  const forms = $$(wrap, 'du-form')
  block.form = forms.length > 0 || undefined
  forms.forEach((f) => f.remove())

  const cardGroups = findCardGroups(wrap).map((g) => {
    const cards = Array.from(g.children).filter((c) => text(c) || c.querySelector('img')).map(extractCard)
    g.remove()
    return cards.map(compact).filter((c) => c.title || c.body || c.image)
  })
  block.cards = cardGroups[0]

  block.facts = findFacts(wrap)

  const images = $$(wrap, 'img').map((img) => {
    const src = img.getAttribute('src')
    img.remove()
    return src
  })
  const unique = [...new Set(images)]
  if (unique.length === 1) block.image = unique[0]
  else block.gallery = unique

  block.actions = $$(wrap, 'a[href]')
    .filter((a) => (BUTTON.test(a.className) || a.getAttribute('role') === 'button') && text(a).length < 60)
    .map((a) => {
      const action = { label: text(a).replace(/[↗↓→»]+$/, '').trim(), url: a.getAttribute('href') }
      a.remove()
      return action
    })
    .filter((a) => a.label && a.url)

  block.body = toMarkdown(wrap.innerHTML)
  const extra = cardGroups.slice(1).map((cards) => ({ cards }))
  return [compact(block), ...extra]
}

export function extractBlocks(html) {
  const doc = parse(html)
  const heroImages = cssHeroImages(doc)
  cleanTree(doc)
  const root = doc.body
  const tag = headingLevel(root)
  const sections = partition(root, tag).flatMap((g) => extractSection(doc, g, tag))

  let hero
  const heroIndex = sections.findIndex((s) => s.level === 'h1')
  if (heroIndex !== -1 && heroIndex <= 1) {
    const [h] = sections.splice(heroIndex, 1)
    const [lead, ...rest] = (h.body || '').split(/\n{2,}/)
    hero = compact({
      eyebrow: h.eyebrow,
      title: h.title,
      subtitle: h.subtitle,
      lead: lead && !/^[#>*-]/.test(lead) ? lead : undefined,
      image: h.background || h.image || heroImages[0] || h.gallery?.[0],
      actions: h.actions,
    })
    const leftover = compact({
      body: (lead && /^[#>*-]/.test(lead) ? [lead, ...rest] : rest).join('\n\n'),
      cards: h.cards,
      gallery: h.image || h.background || heroImages.length ? h.gallery : h.gallery?.slice(1),
      faq: h.faq,
      video: h.video,
      form: h.form,
    })
    if (Object.keys(leftover).length) sections.splice(heroIndex, 0, leftover)
    if (h.facts) hero.facts = h.facts
  }
  for (const s of sections) delete s.level
  return compact({ hero, sections: sections.filter((s) => Object.keys(s).some((k) => k !== 'id')) })
}
