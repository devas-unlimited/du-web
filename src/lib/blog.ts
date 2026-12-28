import { useEffect, useState } from 'react';
import { configured, getSupabase, type Database } from '@/lib/supabase';

export type Post = Database['public']['Tables']['blog_posts']['Row'];
export type PostSummary = Omit<Post, 'body'>;
export type PostFields = Omit<Database['public']['Tables']['blog_posts']['Insert'], 'slug'>;
const pageSize = 12;

export function usePosts(admin = false, filter?: 'drafts' | 'published', search = '') {
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }
    let current = true;
    setLoading(true);
    setError('');
    const query = getSupabase()
      .from('blog_posts')
      .select('id, slug, title, author, excerpt, cover_url, is_published, published_at, updated_at');
    if (!admin || filter) query.eq('is_published', !admin || filter === 'published');
    if (search) query.ilike('title', `%${search}%`);
    const start = page * pageSize;
    query
      .order(admin ? 'updated_at' : 'published_at', { ascending: false })
      .order('id', { ascending: false })
      .range(start, start + pageSize)
      .then(({ data, error }) => {
        if (!current) return;
        if (error) setError('Could not load posts. Please try again.');
        else {
          setPosts((previous) => [...previous.slice(0, start), ...data.slice(0, pageSize)]);
          setMore(data.length > pageSize);
        }
        setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [page, admin, attempt, filter, search]);

  return {
    posts,
    more,
    loading,
    error,
    loadMore: () => setPage(page + 1),
    retry: () => setAttempt(attempt + 1),
    refresh: () => {
      setPage(0);
      setAttempt(attempt + 1);
    },
  };
}

export function usePost(key: string, admin = false) {
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!configured || !key) {
      setLoading(false);
      return;
    }
    let current = true;
    const query = getSupabase()
      .from('blog_posts')
      .select('*')
      .eq(admin ? 'id' : 'slug', key);
    if (!admin) query.eq('is_published', true);
    query.maybeSingle().then(({ data, error }) => {
      if (!current) return;
      if (error) setError('Could not load this post. Please try again.');
      setPost(data);
      setLoading(false);
    });
    return () => {
      current = false;
    };
  }, [key, admin]);
  return { post, loading, error };
}

export function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}
