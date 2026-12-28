import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink, Save, Search, Trash2 } from 'lucide-react';
import PostWriter from '@/components/PostWriter';
import ArticleBody from '@/components/ArticleBody';
import { formatDate, usePost, usePosts, type PostFields, type PostSummary } from '@/lib/blog';
import { uniqueSlug } from '@/lib/slug';
import { getSupabase } from '@/lib/supabase';

export default function AdminBlog({ editor }: { editor?: string }) {
  const [search, setSearch] = useState('');
  if (editor !== undefined && editor !== 'drafts' && editor !== 'published') return <PostEditor id={editor} />;
  return (
    <>
      <label className="mb-4 flex items-center gap-3 rounded-xl border bg-white px-4 py-3">
        <Search size={17} />
        <input
          type="search"
          className="min-w-0 flex-1 text-sm"
          placeholder="Search posts by title"
          aria-label="Search posts by title"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <PostList key={search} search={search.trim()} filter={editor} />
    </>
  );
}

function PostList({ search, filter }: { search: string; filter?: 'drafts' | 'published' }) {
  const { posts, loading, more, loadMore, error, retry, refresh } = usePosts(true, filter, search);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState('');

  async function remove(post: PostSummary) {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    setDeleting(true);
    const { error } = await getSupabase().from('blog_posts').delete().eq('id', post.id).select('id').single();
    setDeleting(false);
    setNotice(error ? 'Could not delete the post. Try again.' : 'Post deleted.');
    if (!error) refresh();
  }

  return (
    <div className="divide-y rounded-2xl border bg-white text-sm shadow-sm">
      {notice && (
        <p role="status" className="p-5">
          {notice}
        </p>
      )}
      {posts.map((post) => (
        <div key={post.id} className="flex flex-wrap items-center gap-3 p-5">
          <Link
            to={`/admin/blog/${post.id}`}
            className="min-w-0 flex-[1_1_15rem] break-words font-medium hover:text-maroon"
          >
            {post.title}
            <span className="mt-1 block text-xs font-normal text-ink/60">
              Updated {formatDate(post.updated_at)}
            </span>
          </Link>
          <span
            className={`rounded-full px-3 py-1 text-xs ${post.is_published ? 'bg-green-50 text-green' : 'bg-gold-50 text-amber-900'}`}
          >
            {post.is_published ? 'Published' : 'Draft'}
          </span>
          {post.is_published && (
            <Link to={`/blog/${post.slug}`} aria-label={`View ${post.title}`} className="p-2">
              <ExternalLink size={16} />
            </Link>
          )}
          <Link to={`/admin/blog/${post.id}`} className="p-2 font-medium text-maroon">
            Edit
          </Link>
          <button
            disabled={deleting || loading}
            onClick={() => remove(post)}
            aria-label={`Delete ${post.title}`}
            className="rounded-lg p-2 hover:bg-maroon-50 hover:text-maroon"
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}
      {loading ? (
        <p className="p-6">Loading posts…</p>
      ) : error ? (
        <p className="p-6" role="alert">
          {error}{' '}
          <button onClick={retry} className="underline">
            Retry
          </button>
        </p>
      ) : !posts.length ? (
        <p className="p-10 text-center">
          {search || filter
            ? 'No matching posts.'
            : 'No posts yet. Select New post to write your first article.'}
        </p>
      ) : (
        more && (
          <button onClick={loadMore} className="w-full p-5 text-green">
            Load more
          </button>
        )
      )}
    </div>
  );
}

const field =
  'mt-2 block w-full rounded-xl border border-black/10 bg-cream px-4 py-3 font-normal focus:outline-green';

function PostEditor({ id }: { id: string }) {
  const navigate = useNavigate();
  const create = id === 'new';
  const { post, loading, error } = usePost(create ? '' : id, true);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [preview, setPreview] = useState<PostFields | null>(null);
  if (loading) return <p role="status">Loading editor…</p>;
  if (!create && !post)
    return (
      <p>
        {error || 'Post not found.'}{' '}
        <Link to="/admin/blog" className="underline">
          Back to Blog
        </Link>
      </p>
    );

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const action = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    if (!action || busy) return;
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    const fields: PostFields = {
      title: value('title'),
      author: value('author'),
      excerpt: value('excerpt'),
      cover_url: value('cover_url'),
      body: value('body'),
      is_published: action === 'publish',
    };
    if (!fields.title) return setProblem('Enter a title.');
    if (fields.is_published && !fields.body) return setProblem('Add article text before publishing.');
    if (fields.cover_url && !/^https:\/\/\S+$/.test(fields.cover_url))
      return setProblem('Use an HTTPS image URL.');
    setProblem('');
    if (action === 'preview') {
      setPreview(fields);
      window.scrollTo(0, 0);
      return;
    }
    setBusy(true);
    const db = getSupabase();
    const query = post
      ? db.from('blog_posts').update(fields).eq('id', post.id)
      : db.from('blog_posts').insert({
          ...fields,
          slug: `${uniqueSlug(fields.title, [], 'post')}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(16)}`,
        });
    const { error } = await query.select('id').single();
    setBusy(false);
    if (error) return setProblem('Could not save the post. Check your connection and try again.');
    navigate('/admin/blog', { replace: true });
  }

  return (
    <>
      {preview && (
        <div className="screen-enter">
          <button
            className="mb-5 rounded-xl border bg-white px-5 py-3 text-sm"
            onClick={() => setPreview(null)}
          >
            Back to editor
          </button>
          <article className="rounded-2xl bg-ivory px-5 py-10 [overflow-wrap:anywhere] sm:px-10">
            <header className="mx-auto mb-8 max-w-3xl text-center">
              <p className="text-xs text-green">{preview.author || 'Devas Unlimited'}</p>
              <h2 className="mt-4 font-serif text-5xl font-semibold text-green-dark">{preview.title}</h2>
              <p className="mt-6 font-serif text-2xl italic">{preview.excerpt}</p>
            </header>
            {preview.cover_url && (
              <img
                src={preview.cover_url}
                className="aspect-[16/10] w-full rounded-3xl object-cover"
                alt=""
              />
            )}
            <ArticleBody body={preview.body} />
          </article>
        </div>
      )}
      <form
        onSubmit={save}
        className={`${preview ? 'hidden' : 'grid'} min-w-0 gap-5 rounded-2xl border bg-white p-5 text-sm font-medium shadow-sm sm:p-8`}
      >
        <label>
          Title
          <input className={field} name="title" required maxLength={180} defaultValue={post?.title} />
        </label>
        <div className="grid gap-5 md:grid-cols-2">
          <label>
            Author
            <input
              className={field}
              name="author"
              placeholder="Devas Unlimited"
              defaultValue={post?.author}
            />
          </label>
          <label>
            Cover image URL
            <input
              className={field}
              type="url"
              name="cover_url"
              placeholder="https://"
              defaultValue={post?.cover_url}
            />
          </label>
        </div>
        <label>
          Excerpt
          <textarea className={field} name="excerpt" rows={3} defaultValue={post?.excerpt} />
        </label>
        <PostWriter initial={post?.body ?? ''} />
        {problem && (
          <p role="alert" className="text-maroon">
            {problem}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-end gap-4">
          <Link to="/admin/blog">Cancel</Link>
          <button value="preview" disabled={busy} className="rounded-xl border px-5 py-3">
            Preview
          </button>
          <button
            value="draft"
            disabled={busy}
            className="rounded-xl border border-green px-5 py-3 text-green"
          >
            {post?.is_published ? 'Unpublish to draft' : 'Save draft'}
          </button>
          <button
            value="publish"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-maroon px-6 py-3 text-white disabled:opacity-60"
          >
            <Save size={16} />
            {busy ? 'Saving…' : post?.is_published ? 'Update post' : 'Publish'}
          </button>
        </div>
      </form>
    </>
  );
}
