import { useCallback, useState } from 'react'
import { supabase } from '../lib/supabase'
import useQuery from '../lib/useQuery'
import { allRows } from '../content/remote'

const common = { title: 'text', status: ['draft', 'published', 'archived'], sort_order: 'number' }
const editors = {
  events: {
    ...common, slug: 'text', category: ['event', 'retreat', 'workshop'], mode: ['online', 'in_person', 'hybrid'],
    start_date: 'date', end_date: 'date', date_label: 'text', location: 'text', image: 'text',
    summary: 'textarea', page_path: 'text', registration_url: 'text', video_url: 'text',
    recording_path: 'text', recording_note: 'textarea',
  },
  announcements: {
    ...common, category: 'category', body: 'textarea', image: 'text', cta_label: 'text', cta_url: 'text',
    pinned: 'checkbox', publish_at: 'datetime-local', expires_at: 'datetime-local',
  },
  products: {
    ...common, key: 'text', category: 'category', duration: 'text', format: 'text', summary: 'textarea',
    details: 'textarea', price_inr: 'number', price_usd: 'number', price_label_inr: 'text', price_label_usd: 'text',
  },
  product_categories: { label: 'text', description: 'textarea', sort_order: 'number' },
  announcement_categories: { slug: 'text', label: 'text', description: 'textarea', sort_order: 'number' },
}

function localTime(value) {
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function ListingEditor({ table, userId }) {
  const [now] = useState(() => new Date())
  const fields = editors[table]
  const primary = table === 'announcement_categories' ? 'slug' : 'id'
  const load = useCallback(async () => {
    const rows = await allRows(() => supabase.from(table).select('*').order('sort_order').order(primary))
    const taxonomy = table === 'products' ? 'product_categories' : 'announcement_categories'
    const categories = fields.category === 'category'
      ? await allRows(() => supabase.from(taxonomy).select('*').order('sort_order').order('label')) : []
    return { rows, categories }
  }, [table, fields, primary])
  const result = useQuery(table, load)
  const [selected, select] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  if (result.error) return <p role="alert">{result.error.message}</p>
  if (!result.data) return <p>Loading...</p>
  const { rows, categories } = result.data
  const current = rows.find((row) => String(row[primary]) === selected)
  const row = current ?? { status: 'draft', sort_order: 0, publish_at: now, category: table === 'events' ? 'event' : '' }

  async function save(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = {}
    for (const [name, type] of Object.entries(fields)) {
      const value = form.get(name)
      values[name] = type === 'checkbox' ? form.has(name) : !value ? null
        : type === 'datetime-local' ? new Date(value).toISOString() : type === 'number' ? Number(value) : value
    }
    if (fields.status) values.updated_by = userId
    setSaving(true)
    try {
      const query = supabase.from(table)
      const write = current ? query.update(values).eq(primary, current[primary]) : query.insert(values)
      const { data, error } = await write.select(primary).single()
      if (error) throw error
      select(String(data[primary]))
      setMessage('Saved')
      result.retry()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="du-admin__card">
      <h2>{table.replaceAll('_', ' ')}</h2>
      <label>Choose a record
        <select disabled={saving} value={selected} onChange={(e) => { select(e.target.value); setMessage('') }}>
          <option value="">Create new</option>
          {rows.map((item) => <option key={item[primary]} value={item[primary]}>{item.title || item.label} {item.status}</option>)}
        </select>
      </label>
      <form key={selected} onSubmit={save}>
        {Object.entries(fields).map(([name, type]) => {
          const value = row[name] ?? ''
          const required = ['title', 'status', 'slug', 'key', 'label', 'sort_order', 'publish_at'].includes(name)
          return <label key={name}>{name.replaceAll('_', ' ')}
            {type === 'textarea' ? <textarea name={name} defaultValue={value} />
              : type === 'checkbox' ? <input name={name} type="checkbox" defaultChecked={Boolean(value)} />
              : Array.isArray(type) || type === 'category' ? (
                <select name={name} defaultValue={value} required={required || (name === 'category' && table === 'events')}>
                  <option value="">None</option>
                  {type === 'category'
                    ? categories.map((c) => <option key={c.slug ?? c.id} value={c.slug ?? c.label}>{c.label}</option>)
                    : type.map((option) => <option key={option}>{option}</option>)}
                </select>
              ) : <input name={name} type={type} required={required} defaultValue={type === 'datetime-local' && value ? localTime(value) : value} />}
          </label>
        })}
        <button disabled={saving} type="submit">Save</button>
        <p role="status">{message}</p>
      </form>
    </div>
  )
}
