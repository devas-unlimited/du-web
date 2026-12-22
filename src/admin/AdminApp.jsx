import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { marked } from 'marked'
import { supabase, supabaseConfigured } from '../lib/supabase'
import {
  listActivity,
  listDocuments,
  listMedia,
  listProducts,
  listRevisions,
  loadNavigation,
  restoreRevision,
  saveDocument,
  saveMedia,
  saveNavigation,
  saveProduct,
  signIn,
  signOut,
  staffSession,
} from './api'
import './Admin.css'

const htmlOf = (value) => {
  if (!value) return ''
  return /<[a-z][\s\S]*>/i.test(value) ? value : marked.parse(value, { async: false })
}

function useStaff() {
  const [state, setState] = useState({ ready: false, user: null, role: null, error: '' })
  useEffect(() => {
    if (!supabase) {
      setState({ ready: true, user: null, role: null, error: '' })
      return undefined
    }
    let ignore = false
    staffSession()
      .then((session) => !ignore && setState({ ready: true, ...session, error: '' }))
      .catch((error) => !ignore && setState({ ready: true, user: null, role: null, error: error.message }))
    const { data } = supabase.auth.onAuthStateChange(() => {
      staffSession()
        .then((session) => setState({ ready: true, ...session, error: '' }))
        .catch((error) => setState({ ready: true, user: null, role: null, error: error.message }))
    })
    return () => {
      ignore = true
      data.subscription.unsubscribe()
    }
  }, [])
  return state
}

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (!supabaseConfigured) {
    return (
      <form className="du-admin__login">
        <h1>Admin</h1>
        <p>Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then apply the Supabase migrations.</p>
      </form>
    )
  }

  return (
    <form
      className="du-admin__login"
      onSubmit={async (event) => {
        event.preventDefault()
        setError('')
        try {
          const session = await signIn(email, password)
          if (!session.role) {
            setError('This account is not a staff member.')
            await signOut()
            return
          }
          navigate('/admin/documents')
        } catch (err) {
          setError(err.message)
        }
      }}
    >
      <h1>Staff sign in</h1>
      <label>
        Email
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      </label>
      <label>
        Password
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
      </label>
      {error && <p className="du-admin__error">{error}</p>}
      <button type="submit">Sign in</button>
    </form>
  )
}

function Shell({ role, children }) {
  return (
    <div className="du-admin">
      <header className="du-admin__bar">
        <strong>Devas admin</strong>
        <nav>
          <NavLink to="/admin/documents">Pages</NavLink>
          <NavLink to="/admin/products">Recordings</NavLink>
          <NavLink to="/admin/navigation">Navigation</NavLink>
          <NavLink to="/admin/media">Media</NavLink>
          <NavLink to="/admin/activity">Activity</NavLink>
        </nav>
        <span>{role}</span>
        <button type="button" className="is-ghost" onClick={() => signOut()}>
          Sign out
        </button>
      </header>
      <main className="du-admin__main">{children}</main>
    </div>
  )
}

function DocumentList() {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  useEffect(() => {
    listDocuments().then(setRows).catch((err) => setError(err.message))
  }, [])
  const shown = rows.filter((row) => `${row.title} ${row.path}`.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <div className="du-admin__card">
      <div className="du-admin__actions">
        <NavLink to="/admin/documents/new">New page</NavLink>
      </div>
      <label>
        Search
        <input value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {error && <p className="du-admin__error">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Title</th>
            <th>Path</th>
            <th>Type</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => (
            <tr key={row.id}>
              <td>
                <NavLink to={`/admin/documents/${row.id}`}>{row.title}</NavLink>
              </td>
              <td>{row.path}</td>
              <td>{row.doc_type}</td>
              <td>{row.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function sectionSource(section) {
  return {
    ...section,
    body: section.body ?? '',
    faq: section.faq ?? [],
  }
}

function renderSection(section) {
  return {
    ...section,
    body: section.body ? htmlOf(section.body) : section.body,
    faq: (section.faq ?? []).map((item) => ({ ...item, answer: item.answer ? htmlOf(item.answer) : item.answer })),
  }
}

function DocumentEditor({ userId }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const creating = id === 'new'
  const [doc, setDoc] = useState(null)
  const [sections, setSections] = useState([])
  const [body, setBody] = useState('')
  const [revisions, setRevisions] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [drag, setDrag] = useState(null)

  useEffect(() => {
    if (creating) {
      setDoc({
        path: '/',
        slug: '',
        doc_type: 'page',
        layout: 'page',
        status: 'draft',
        title: '',
        description: '',
        indexable: true,
        seo_title: '',
        seo_description: '',
        canonical_url: '',
        og_image: '',
      })
      return undefined
    }
    listDocuments()
      .then((rows) => {
        const row = rows.find((item) => String(item.id) === id)
        if (!row) throw new Error('Document not found')
        setDoc(row)
        setSections((row.sections_source ?? row.sections ?? []).map(sectionSource))
        setBody(row.body_source || row.body_html || '')
      })
      .catch((err) => setError(err.message))
    listRevisions(Number(id)).then(setRevisions).catch(() => setRevisions([]))
    return undefined
  }, [creating, id])

  if (!doc) return error ? <p className="du-admin__error">{error}</p> : <p>Loading…</p>

  const prose = doc.doc_type === 'post' || doc.doc_type === 'legal'
  const set = (key, value) => setDoc((current) => ({ ...current, [key]: value }))

  async function onSave(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    try {
      const path = doc.path.endsWith('/') ? doc.path : `${doc.path}/`
      const payload = {
        ...doc,
        path,
        slug: path.split('/').filter(Boolean).at(-1) ?? '',
        published_at: doc.status === 'published' ? doc.published_at || new Date().toISOString() : doc.published_at,
        indexable: doc.indexable !== false,
      }
      if (prose) {
        payload.body_source = body
        payload.body_html = htmlOf(body)
      } else {
        payload.sections_source = sections
        payload.sections = sections.map(renderSection)
      }
      delete payload.created_at
      delete payload.updated_at
      const saved = await saveDocument(payload, userId)
      setNotice('Saved')
      if (creating) navigate(`/admin/documents/${saved.id}`)
    } catch (err) {
      setError(err.message)
    }
  }

  function updateSection(index, patch) {
    setSections((current) => current.map((section, i) => (i === index ? { ...section, ...patch } : section)))
  }

  return (
    <form className="du-admin__card" onSubmit={onSave}>
      <div className="du-admin__row">
        <label>
          Title
          <input value={doc.title} onChange={(event) => set('title', event.target.value)} required />
        </label>
        <label>
          Path
          <input value={doc.path} onChange={(event) => set('path', event.target.value)} required />
        </label>
      </div>
      <div className="du-admin__row">
        <label>
          Type
          <select value={doc.doc_type} onChange={(event) => set('doc_type', event.target.value)}>
            {['page', 'service', 'post', 'shop', 'legal'].map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select value={doc.status} onChange={(event) => set('status', event.target.value)}>
            {['draft', 'published', 'archived'].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Description
        <textarea value={doc.description ?? ''} onChange={(event) => set('description', event.target.value)} />
      </label>
      <div className="du-admin__row">
        <label>
          SEO title
          <input value={doc.seo_title ?? ''} onChange={(event) => set('seo_title', event.target.value)} />
        </label>
        <label>
          Canonical URL
          <input value={doc.canonical_url ?? ''} onChange={(event) => set('canonical_url', event.target.value)} />
        </label>
      </div>
      <label>
        SEO description
        <textarea value={doc.seo_description ?? ''} onChange={(event) => set('seo_description', event.target.value)} />
      </label>
      <div className="du-admin__row">
        <label>
          Social image
          <input value={doc.og_image ?? ''} onChange={(event) => set('og_image', event.target.value)} />
        </label>
        <label>
          Publish at
          <input type="datetime-local" value={doc.publish_at ? doc.publish_at.slice(0, 16) : ''} onChange={(event) => set('publish_at', event.target.value ? new Date(event.target.value).toISOString() : null)} />
        </label>
      </div>
      <label>
        <span>Indexing</span>
        <select value={doc.indexable === false ? 'no' : 'yes'} onChange={(event) => set('indexable', event.target.value === 'yes')}>
          <option value="yes">Index</option>
          <option value="no">Noindex</option>
        </select>
      </label>
      {prose ? (
        <label>
          Body
          <textarea value={body} onChange={(event) => setBody(event.target.value)} />
        </label>
      ) : (
        <>
          <div className="du-admin__actions">
            <button type="button" className="is-ghost" onClick={() => setSections((current) => [...current, { title: 'New section', body: '' }])}>
              Add section
            </button>
          </div>
          {sections.map((section, index) => (
            <article
              key={`${section.id ?? section.title ?? 'section'}-${index}`}
              className="du-admin__section"
              draggable
              onDragStart={() => setDrag(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (drag == null || drag === index) return
                setSections((current) => {
                  const next = current.slice()
                  const [item] = next.splice(drag, 1)
                  next.splice(index, 0, item)
                  return next
                })
                setDrag(null)
              }}
            >
              <header>
                <strong>Section {index + 1}</strong>
                <span>
                  <button type="button" className="is-ghost" onClick={() => setSections((current) => [...current.slice(0, index + 1), structuredClone(section), ...current.slice(index + 1)])}>
                    Duplicate
                  </button>
                  <button type="button" className="is-ghost" onClick={() => setSections((current) => current.filter((_, i) => i !== index))}>
                    Remove
                  </button>
                </span>
              </header>
              <label>
                Title
                <input value={section.title ?? ''} onChange={(event) => updateSection(index, { title: event.target.value })} />
              </label>
              <label>
                Body
                <textarea value={section.body ?? ''} onChange={(event) => updateSection(index, { body: event.target.value })} />
              </label>
              <label>
                Image
                <input value={section.image ?? ''} onChange={(event) => updateSection(index, { image: event.target.value })} />
              </label>
              {(section.faq ?? []).map((item, faqIndex) => (
                <div key={faqIndex} className="du-admin__row">
                  <label>
                    Question
                    <input value={item.question ?? ''} onChange={(event) => updateSection(index, { faq: section.faq.map((faq, i) => (i === faqIndex ? { ...faq, question: event.target.value } : faq)) })} />
                  </label>
                  <label>
                    Answer
                    <textarea value={item.answer ?? ''} onChange={(event) => updateSection(index, { faq: section.faq.map((faq, i) => (i === faqIndex ? { ...faq, answer: event.target.value } : faq)) })} />
                  </label>
                </div>
              ))}
              <button type="button" className="is-ghost" onClick={() => updateSection(index, { faq: [...(section.faq ?? []), { question: '', answer: '' }] })}>
                Add FAQ
              </button>
            </article>
          ))}
        </>
      )}
      {error && <p className="du-admin__error">{error}</p>}
      {notice && <p>{notice}</p>}
      <div className="du-admin__actions">
        <button type="submit">Save</button>
        <button type="button" className="is-ghost" onClick={() => set('status', 'published')}>
          Mark published
        </button>
        <button type="button" className="is-ghost" onClick={() => set('status', 'archived')}>
          Archive
        </button>
      </div>
      {revisions.length > 0 && (
        <>
          <h2>Previous versions</h2>
          <ul>
            {revisions.map((revision) => (
              <li key={revision.id}>
                Version {revision.revision} · {new Date(revision.created_at).toLocaleString()}{' '}
                <button
                  type="button"
                  className="is-ghost"
                  onClick={async () => {
                    await restoreRevision(doc.id, revision.revision, userId)
                    navigate(0)
                  }}
                >
                  Restore
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </form>
  )
}

function Products({ userId }) {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    listProducts().then(setRows).catch((err) => setError(err.message))
  }, [])
  return (
    <div className="du-admin__card">
      {error && <p className="du-admin__error">{error}</p>}
      {rows.map((product) => (
        <form
          key={product.id}
          onSubmit={async (event) => {
            event.preventDefault()
            const saved = await saveProduct(product, userId)
            setRows((current) => current.map((item) => (item.id === saved.id ? saved : item)))
          }}
        >
          <div className="du-admin__row">
            <label>
              Title
              <input value={product.title} onChange={(event) => setRows((current) => current.map((item) => (item.id === product.id ? { ...item, title: event.target.value } : item)))} />
            </label>
            <label>
              India price
              <input value={product.price_label_inr ?? (product.price_inr ?? '')} onChange={(event) => setRows((current) => current.map((item) => (item.id === product.id ? { ...item, price_label_inr: event.target.value, price_inr: Number(event.target.value.replace(/[^\d]/g, '')) || null } : item)))} />
            </label>
          </div>
          <button type="submit">Save</button>
        </form>
      ))}
    </div>
  )
}

function NavigationEditor({ userId }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    loadNavigation()
      .then((row) => setText(JSON.stringify({ items: row?.items ?? [], cta: row?.cta ?? null }, null, 2)))
      .catch((err) => setError(err.message))
  }, [])
  return (
    <form
      className="du-admin__card"
      onSubmit={async (event) => {
        event.preventDefault()
        setError('')
        try {
          const parsed = JSON.parse(text)
          await saveNavigation(parsed.items, parsed.cta, userId)
          setNotice('Navigation saved')
        } catch (err) {
          setError(err.message)
        }
      }}
    >
      <label>
        Menu JSON
        <textarea value={text} onChange={(event) => setText(event.target.value)} style={{ minHeight: 360 }} />
      </label>
      {error && <p className="du-admin__error">{error}</p>}
      {notice && <p>{notice}</p>}
      <button type="submit">Save navigation</button>
    </form>
  )
}

function MediaLibrary({ userId }) {
  const [rows, setRows] = useState([])
  const [path, setPath] = useState('')
  const [alt, setAlt] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    listMedia().then(setRows).catch((err) => setError(err.message))
  }, [])
  return (
    <div className="du-admin__card">
      {error && <p className="du-admin__error">{error}</p>}
      <form
        onSubmit={async (event) => {
          event.preventDefault()
          const saved = await saveMedia({ path, alt }, userId)
          setRows((current) => [...current, saved])
          setPath('')
          setAlt('')
        }}
      >
        <div className="du-admin__row">
          <label>
            Path
            <input value={path} onChange={(event) => setPath(event.target.value)} required />
          </label>
          <label>
            Alt text
            <input value={alt} onChange={(event) => setAlt(event.target.value)} />
          </label>
        </div>
        <button type="submit">Add media</button>
      </form>
      <ul>
        {rows.map((asset) => (
          <li key={asset.id}>
            {asset.path} {asset.alt ? `— ${asset.alt}` : ''}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Activity() {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    listActivity().then(setRows).catch((err) => setError(err.message))
  }, [])
  return (
    <div className="du-admin__card">
      {error && <p className="du-admin__error">{error}</p>}
      <ul>
        {rows.map((row) => (
          <li key={row.id}>
            {row.action} {row.entity} {row.entity_id} · {new Date(row.created_at).toLocaleString()}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function AdminApp() {
  const session = useStaff()
  useEffect(() => {
    document.title = 'Admin – Devas Unlimited'
    let robots = document.querySelector('meta[name="robots"]')
    if (!robots) {
      robots = document.createElement('meta')
      robots.name = 'robots'
      document.head.appendChild(robots)
    }
    robots.content = 'noindex, nofollow'
  }, [])

  if (!session.ready) return <p className="du-admin">Loading…</p>
  if (!session.user || !session.role) {
    return (
      <div className="du-admin">
        <Routes>
          <Route path="*" element={<Login />} />
        </Routes>
      </div>
    )
  }

  return (
    <Shell role={session.role}>
      <Routes>
        <Route index element={<Navigate to="documents" replace />} />
        <Route path="documents" element={<DocumentList />} />
        <Route path="documents/:id" element={<DocumentEditor userId={session.user.id} />} />
        <Route path="products" element={<Products userId={session.user.id} />} />
        <Route path="navigation" element={<NavigationEditor userId={session.user.id} />} />
        <Route path="media" element={<MediaLibrary userId={session.user.id} />} />
        <Route path="activity" element={<Activity />} />
      </Routes>
    </Shell>
  )
}
