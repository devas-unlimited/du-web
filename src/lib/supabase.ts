import { createClient } from '@supabase/supabase-js';

export type ProfileFields = { first_name: string; last_name: string; phone: string; place: string };
export type Profile = ProfileFields & { user_id: string; completed_at: string; is_suspended: boolean };
export type SiteUser = { [K in keyof ProfileFields]: string | null } & {
  user_id: string;
  email: string | null;
  joined_at: string;
  last_sign_in_at: string | null;
  completed_at: string | null;
  is_suspended: boolean;
  staff_role: 'admin' | 'editor' | null;
  total: number;
};

export type PaymentOrder = {
  order_id: string;
  user_id: string;
  customer_email: string;
  item_kind: 'offer' | 'recording';
  item_id: string;
  title: string;
  amount: number;
  currency: 'INR' | 'USD';
  test_mode: boolean;
  status: 'pending' | 'failed' | 'paid' | 'partially_refunded' | 'refunded';
  payment_id: string | null;
  refunded: number;
  created_at: string;
  paid_at: string | null;
};

export type Database = {
  public: {
    Views: Record<never, never>;
    Functions: {
      list_site_users: {
        Args: { search_text: string; status_filter: string; page_offset: number };
        Returns: SiteUser[];
      };
      set_profile_suspended: {
        Args: { target_id: string; suspended: boolean };
        Returns: undefined;
      };
      reorder_shop: {
        Args: { ordered_ids: string[]; parent_category: string | null };
        Returns: undefined;
      };
      reorder_offers: {
        Args: { ordered_ids: string[]; parent_category: string; parent_group: string | null };
        Returns: undefined;
      };
      reorder_catalog: {
        Args: { ordered_ids: string[]; parent_category: string | null };
        Returns: undefined;
      };
    };
    Tables: {
      payment_orders: {
        Relationships: [];
        Row: PaymentOrder;
        Insert: never;
        Update: never;
      };
      user_profiles: {
        Relationships: [];
        Row: Profile;
        Insert: ProfileFields & { user_id: string };
        Update: Partial<ProfileFields>;
      };
      blog_posts: {
        Relationships: [];
        Row: {
          id: string;
          slug: string;
          title: string;
          author: string;
          excerpt: string;
          cover_url: string;
          body: string;
          is_published: boolean;
          published_at: string | null;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['blog_posts']['Row'], 'id' | 'published_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['blog_posts']['Insert']>;
      };
      offer_categories: {
        Relationships: [];
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          category_type: 'service' | 'retreat' | 'event';
          icon: string | null;
          delivery_mode: string;
          sort_order: number;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database['public']['Tables']['offer_categories']['Row'],
          'id' | 'created_at' | 'updated_at' | 'icon'
        > & { icon?: string | null };
        Update: Partial<Database['public']['Tables']['offer_categories']['Insert']>;
      };
      offer_service_groups: {
        Relationships: [];
        Row: {
          id: string;
          category_id: string;
          slug: string;
          name: string;
          description: string;
          sort_order: number;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database['public']['Tables']['offer_service_groups']['Row'],
          'id' | 'created_at' | 'updated_at'
        >;
        Update: Partial<Database['public']['Tables']['offer_service_groups']['Insert']>;
      };
      offers: {
        Relationships: [];
        Row: {
          id: string;
          category_id: string;
          service_group_id: string | null;
          slug: string;
          title: string;
          summary: string;
          description: string;
          delivery_mode: string;
          audience: string;
          location: string;
          duration_text: string;
          domestic_price: string;
          international_price: string;
          image_url: string;
          registration_url: string;
          details: unknown;
          sort_order: number;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database['public']['Tables']['offers']['Row'],
          'id' | 'created_at' | 'updated_at' | 'registration_url'
        >;
        Update: Partial<Database['public']['Tables']['offers']['Insert']>;
      };
      shop_categories: {
        Relationships: [];
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          sort_order: number;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database['public']['Tables']['shop_categories']['Row'],
          'id' | 'created_at' | 'updated_at'
        >;
        Update: Partial<Database['public']['Tables']['shop_categories']['Insert']>;
      };
      shop_recordings: {
        Relationships: [];
        Row: {
          id: string;
          category_id: string;
          slug: string;
          title: string;
          subtitle: string;
          summary: string;
          about: string;
          media_type: 'Video' | 'Audio';
          duration_minutes: number;
          price_inr: string;
          price_usd: string;
          image_url: string;
          buy_url: string;
          details: unknown;
          sort_order: number;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database['public']['Tables']['shop_recordings']['Row'],
          'id' | 'created_at' | 'updated_at' | 'buy_url'
        >;
        Update: Partial<Database['public']['Tables']['shop_recordings']['Insert']>;
      };
      admin_access: {
        Relationships: [];
        Row: {
          user_id: string;
          role: 'admin' | 'editor';
          is_active: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['admin_access']['Row'], 'created_at'>;
        Update: Partial<Database['public']['Tables']['admin_access']['Insert']>;
      };
    };
  };
};

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const configured = Boolean(supabaseUrl && supabaseAnonKey);
const client = configured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: { flowType: 'pkce' },
    })
  : null;

export function getSupabase() {
  if (!client) throw new Error('Supabase is not configured.');
  return client;
}
