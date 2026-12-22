import { publicDb as supabase } from '../lib/supabase'
import { allRows } from './remote'

const todayIso = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())

/* ---------------------------------------------------------------- What's New */

export const fetchAnnouncementCategories = () =>
  allRows(() => supabase.from('announcement_categories').select('slug,label,description').order('sort_order').order('slug'))

/** Live announcements (RLS only exposes published rows inside their publish/expiry window). */
export const fetchAnnouncements = () =>
  allRows(() => supabase
    .from('announcements')
    .select('id,title,category,body,image,cta_label,cta_url,pinned,publish_at')
    .order('pinned', { ascending: false })
    .order('sort_order')
    .order('publish_at', { ascending: false })
    .order('id'))

/* ---------------------------------------------------------------- Events */

/** Published events split by date: upcoming (not yet ended), past retreats, and past events with recordings. */
export async function fetchEvents() {
  const rows = await allRows(() => supabase
    .from('events')
    .select('id,slug,title,category,summary,location,mode,start_date,end_date,date_label,image,page_path,registration_url,video_url,recording_path,recording_note,featured,sort_order')
    .order('start_date', { ascending: true, nullsFirst: false })
    .order('sort_order')
    .order('id'))
  const today = todayIso()
  const isUpcoming = (e) => Boolean(e.start_date) && (e.end_date ?? e.start_date) >= today
  const bySort = (a, b) => a.sort_order - b.sort_order
  return {
    upcoming: rows.filter(isUpcoming),
    retreats: rows.filter((e) => e.category === 'retreat' && !isUpcoming(e)).sort(bySort),
    recordings: rows.filter((e) => e.recording_path && !isUpcoming(e)).sort(bySort),
  }
}

/* ---------------------------------------------------------------- Shop */

const priceLabel = (label, amount, currency) => {
  if (label) return label
  if (amount == null) return undefined
  return currency === 'INR' ? `₹${Number(amount).toLocaleString('en-IN')}` : `$${amount}`
}

export async function fetchShop() {
  const [categories, products] = await Promise.all([
    allRows(() => supabase.from('product_categories').select('label,description').order('sort_order').order('label')),
    allRows(() => supabase
      .from('products')
      .select('key,title,category,duration,format,summary,details,price_inr,price_usd,price_label_inr,price_label_usd')
      .order('sort_order')
      .order('key')),
  ])
  return {
    categories,
    products: products.map((p) => ({
      ...p,
      price: { india: priceLabel(p.price_label_inr, p.price_inr, 'INR'), international: priceLabel(p.price_label_usd, p.price_usd, 'USD') },
    })),
  }
}

/* ---------------------------------------------------------------- Blog */

/** One page of published posts, newest first. */
export async function fetchPosts({ offset, limit }) {
  const { data, count, error } = await supabase
    .from('documents')
    .select('path,title,description,image,date', { count: 'exact' })
    .eq('doc_type', 'post')
    .eq('status', 'published')
    .order('date', { ascending: false, nullsFirst: false })
    .order('path')
    .range(offset, offset + limit - 1)
  if (error) throw error
  return { posts: data.map((row) => ({ ...row, date: row.date ? String(row.date).slice(0, 10) : null })), total: count }
}
