import { getSupabase, type Database } from '@/lib/supabase';

export type Category = Database['public']['Tables']['offer_categories']['Row'];
export type ServiceGroup = Database['public']['Tables']['offer_service_groups']['Row'];
export type Offer = Database['public']['Tables']['offers']['Row'];
export type OfferInsert = Database['public']['Tables']['offers']['Insert'];
export type OfferUpdate = Database['public']['Tables']['offers']['Update'];
export type CategoryType = Category['category_type'];

// Keep the original singular URLs while allowing many categories per format.
export function categoryKey({ slug }: Category) {
  return ['services', 'retreats', 'events'].includes(slug) ? slug.slice(0, -1) : slug;
}

export type OfferDetailSection = {
  heading: string;
  body: string;
  bullets: string[];
};

export type Catalog = {
  categories: Category[];
  groups: ServiceGroup[];
  offers: Offer[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function parseDetailSections(value: unknown): OfferDetailSection[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    if (!isRecord(item) || typeof item.heading !== 'string' || typeof item.body !== 'string') return [];
    const bullets = Array.isArray(item.bullets)
      ? item.bullets.filter((bullet: unknown): bullet is string => typeof bullet === 'string')
      : [];
    return [{ heading: item.heading, body: item.body, bullets }];
  });
}

declare const __CATALOG_PREVIEW__: Catalog | null;

export async function fetchCatalog(admin = false): Promise<Catalog> {
  if (!admin && __CATALOG_PREVIEW__) return __CATALOG_PREVIEW__;
  const supabase = getSupabase();
  const [categoriesResult, groupsResult, offersResult] = await Promise.all([
    supabase.from('offer_categories').select('*').order('sort_order').order('created_at').order('id'),
    supabase.from('offer_service_groups').select('*').order('sort_order').order('created_at').order('id'),
    supabase.from('offers').select('*').order('sort_order').order('created_at').order('id'),
  ]);

  if (categoriesResult.error || groupsResult.error || offersResult.error) {
    throw new Error('We could not load the offer catalogue.');
  }

  const categories = categoriesResult.data.filter((c) => admin || c.is_published);
  const groups = groupsResult.data.filter(
    (g) => admin || (g.is_published && categories.some((c) => c.id === g.category_id)),
  );
  const offers = offersResult.data.filter(
    (o) =>
      admin ||
      (o.is_published &&
        categories.some((c) => c.id === o.category_id) &&
        (!o.service_group_id || groups.some((g) => g.id === o.service_group_id))),
  );
  return { categories, groups, offers };
}

export async function fetchAdminAccess(userId: string) {
  const { data, error } = await getSupabase()
    .from('admin_access')
    .select('user_id, role, is_active, created_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error('We could not verify admin access.');
  return data;
}

export async function createOffer(payload: OfferInsert) {
  const { data, error } = await getSupabase().from('offers').insert(payload).select().maybeSingle();
  if (error || !data) throw new Error('Could not create this offer.');
  return data;
}

export async function updateOffer(id: string, payload: OfferUpdate) {
  const { data, error } = await getSupabase()
    .from('offers')
    .update(payload)
    .eq('id', id)
    .select()
    .maybeSingle();
  if (error || !data) throw new Error('Could not save this offer.');
  return data;
}

export async function deleteOffer(id: string) {
  const { error } = await getSupabase().from('offers').delete().eq('id', id).select('id').single();
  if (error) throw new Error('Could not remove this offer.');
}
