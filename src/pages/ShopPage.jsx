import { useMemo, useState } from 'react'
import Html from '../components/blocks/Html'
import BlockHero from '../components/blocks/BlockHero'
import { Badge, Button, Section, SectionHeading } from '../components/ui'
import useDocument from '../lib/useDocument'
import useDocumentTitle from '../lib/useDocumentTitle'
import './ShopPage.css'

const ALL = 'All recordings'

function Product({ product, region }) {
  const [open, setOpen] = useState(false)
  const price = product.price?.[region] ?? product.price?.india ?? product.price?.international
  return (
    <article className="du-product">
      <div className="du-product__meta">
        {product.duration && <Badge tone="green">{product.duration}</Badge>}
        {product.format && <Badge>{product.format}</Badge>}
      </div>
      <div className="du-product__category">{product.category}</div>
      <h3>{product.title}</h3>
      {product.summary && <p className="du-product__summary">{product.summary}</p>}
      {product.details && (
        <>
          <button type="button" className="du-product__toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? 'Hide details' : 'View details'} <i className={`fa-solid fa-chevron-${open ? 'up' : 'down'}`} aria-hidden="true" />
          </button>
          {open && <Html html={product.details} className="du-product__details" />}
        </>
      )}
      <div className="du-product__foot">
        {price && <span className="du-product__price">{price}</span>}
        {/* Checkout is a placeholder: /checkout/ links open the "coming soon" notice (see Layout). */}
        <Button to={`/checkout/?product=${product.id ?? ''}`} size="sm">
          Get access
        </Button>
      </div>
    </article>
  )
}

export default function ShopPage({ doc }) {
  const { data, error } = useDocument(doc)
  const [category, setCategory] = useState(ALL)
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('india')
  useDocumentTitle(doc.title, doc.description)

  const q = query.trim().toLowerCase()
  const products = useMemo(
    () =>
      (data?.products ?? []).filter(
        (p) => (category === ALL || p.category === category) && (!q || `${p.title} ${p.summary ?? ''} ${p.category ?? ''}`.toLowerCase().includes(q)),
      ),
    [data, category, q],
  )
  const active = data?.categories?.find((c) => c.label === category)

  return (
    <>
      <BlockHero hero={data?.hero ?? doc.hero} fallbackTitle={doc.title} />
      <Section>
        {error ? (
          <p role="alert">The shop could not be loaded. Please try again.</p>
        ) : data ? (
          <>
            <div className="du-shop__toolbar">
              <div className="du-shop__search">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                <label htmlFor="du-shop-search" className="du-visually-hidden">
                  Search recordings
                </label>
                <input id="du-shop-search" type="search" placeholder="Search recordings…" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <div className="du-shop__region" role="group" aria-label="Pricing region">
                {[
                  ['india', 'India (₹)'],
                  ['international', 'International ($)'],
                ].map(([key, label]) => (
                  <button key={key} type="button" className={region === key ? 'is-active' : ''} aria-pressed={region === key} onClick={() => setRegion(key)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <nav className="du-shop__tabs" aria-label="Categories">
              {[ALL, ...data.categories.map((c) => c.label)].map((label) => (
                <button key={label} type="button" className={category === label ? 'is-active' : ''} aria-pressed={category === label} onClick={() => setCategory(label)}>
                  {label}
                </button>
              ))}
            </nav>
            <SectionHeading
              eyebrow={`${products.length} recording${products.length === 1 ? '' : 's'}`}
              title={category}
              lead={active?.description ?? 'Explore the full library of spiritual workshops and guided practices.'}
            />
            {products.length ? (
              <div className="du-shop__grid">
                {products.map((p) => (
                  <Product key={p.id ?? p.title} product={p} region={region} />
                ))}
              </div>
            ) : (
              <p className="du-shop__empty">No recordings match your search.</p>
            )}
          </>
        ) : (
          <div className="du-loading" aria-busy="true" />
        )}
      </Section>
    </>
  )
}
