import { useEffect, useState } from 'react';
import { getSupabase, type Database } from '@/lib/supabase';

export type ShopCategory = Database['public']['Tables']['shop_categories']['Row'];
export type ShopRecording = Database['public']['Tables']['shop_recordings']['Row'];
export type ShopRecordingInsert = Database['public']['Tables']['shop_recordings']['Insert'];
export type ShopRecordingUpdate = Database['public']['Tables']['shop_recordings']['Update'];
export type ShopCategoryInsert = Database['public']['Tables']['shop_categories']['Insert'];
export type ShopCategoryUpdate = Database['public']['Tables']['shop_categories']['Update'];

export type ShopData = {
  categories: ShopCategory[];
  recordings: ShopRecording[];
};

declare const __SHOP_PREVIEW__: ShopData | null;

export async function fetchShop(admin = false): Promise<ShopData> {
  if (!admin && __SHOP_PREVIEW__) return __SHOP_PREVIEW__;
  const supabase = getSupabase();
  const [categoriesResult, recordingsResult] = await Promise.all([
    supabase.from('shop_categories').select('*').order('sort_order').order('created_at').order('id'),
    supabase.from('shop_recordings').select('*').order('sort_order').order('created_at').order('id'),
  ]);
  if (categoriesResult.error || recordingsResult.error) {
    throw new Error('We could not load the shop.');
  }
  const categories = categoriesResult.data.filter((c) => admin || c.is_published);
  const recordings = recordingsResult.data.filter(
    (r) => admin || (r.is_published && categories.some((c) => c.id === r.category_id)),
  );
  return { categories, recordings };
}

export async function createRecording(payload: ShopRecordingInsert) {
  const { data, error } = await getSupabase().from('shop_recordings').insert(payload).select().maybeSingle();
  if (error || !data) throw new Error('Could not create this recording.');
  return data;
}

export async function updateRecording(id: string, payload: ShopRecordingUpdate) {
  const { data, error } = await getSupabase()
    .from('shop_recordings')
    .update(payload)
    .eq('id', id)
    .select()
    .maybeSingle();
  if (error || !data) throw new Error('Could not save this recording.');
  return data;
}

export async function deleteRecording(id: string) {
  const { error } = await getSupabase().from('shop_recordings').delete().eq('id', id).select('id').single();
  if (error) throw new Error('Could not remove this recording.');
}

export function useShop(admin = false) {
  const [shop, setShop] = useState<ShopData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    fetchShop(admin)
      .then((data) => {
        if (mounted) setShop(data);
      })
      .catch(() => {
        if (mounted) setError('We could not load the shop right now. Please try again shortly.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [admin, attempt]);
  return { shop, loading, error, retry: () => setAttempt(attempt + 1) };
}

export function formatDuration(minutes: number) {
  if (!minutes) return '';
  return `${minutes} min`;
}

export function purchaseLink(recording: ShopRecording, email: string) {
  const checkout = recording.buy_url.startsWith('https://') && URL.canParse(recording.buy_url);
  return {
    href: checkout
      ? recording.buy_url
      : `mailto:${email}?subject=${encodeURIComponent(`Purchase: ${recording.title}`)}`,
    label: checkout ? 'Buy this recording' : 'Enquire by email',
    price:
      [recording.price_inr, recording.price_usd].filter(Boolean).join(' / ') ||
      (checkout ? 'Price at checkout' : 'Price on request'),
  };
}
