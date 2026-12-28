import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Flower2 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { formatDate, usePost, usePosts, type PostSummary } from '@/lib/blog';
import ArticleBody from '@/components/ArticleBody';

export default function BlogPage() {
  const slug = useLocation().pathname.slice('/blog/'.length).replace(/\/$/, '');
  return (
    <main className="min-h-screen pt-16 [overflow-wrap:anywhere]">
      {slug ? <Article slug={slug} /> : <Journal />}
    </main>
  );
}

function Cover({ post, featured }: { post: PostSummary; featured: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={`blog-cover relative isolate grid place-items-center overflow-hidden rounded-3xl bg-gradient-to-br from-green-dark via-green to-[#91aa76] ${featured ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}
    >
      {post.cover_url && !failed ? (
        <img
          src={post.cover_url}
          alt=""
          loading={featured ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-700 group-hover:scale-105"
        />
      ) : (
        <svg
          viewBox="0 0 600 400"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden
          className="absolute inset-0 h-full w-full"
        >
          <circle cx="390" cy="166" r="69" fill="#fbd97e" />
          {[85, 100, 115].map((r) => (
            <circle key={r} cx="390" cy="166" r={r} fill="none" stroke="#fbd97e" strokeOpacity=".5" />
          ))}
          <path d="M0 170 Q130 125 320 222 T600 180 V400H0" fill="#afc292" />
          <path d="M0 265 C230 365 330 155 600 208 V400H0" fill="#679577" />
          <path d="M0 239 Q130 201 320 300 T600 270 V400H0" fill="#285f4e" />
          <path d="M0 337 C220 405 430 205 600 295 V400H0" fill="#103d31" />
        </svg>
      )}
    </div>
  );
}

function Byline({ post }: { post: PostSummary }) {
  return (
    <p className="text-xs font-medium tracking-wide text-green">
      {post.author || 'Devas Unlimited'}
      {post.published_at && (
        <>
          {' '}
          · <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
        </>
      )}
    </p>
  );
}

function Journal() {
  const { posts, more, loading, error, retry, loadMore } = usePosts();
  useEffect(() => {
    document.title = 'Blog | Devas Unlimited';
  }, []);
  return (
    <div className="screen-enter mx-auto max-w-7xl px-5 pb-24 sm:px-10">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-green/20 py-10 sm:py-14">
        <div>
          <p className="flex items-center gap-3 text-xs uppercase tracking-[.23em] text-maroon">
            <Flower2 size={20} /> Devas Unlimited
          </p>
          <h1 className="mt-3 font-serif text-6xl font-medium text-green-dark sm:text-8xl">Blog</h1>
        </div>
        <p className="max-w-sm font-serif text-2xl italic leading-snug text-green-dark">
          Reflections on spiritual practice, sacred journeys and everyday life.
        </p>
      </header>
      <div className="grid gap-x-8 gap-y-12 pt-10 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post, i) => (
          <Link
            key={post.id}
            to={`/blog/${post.slug}`}
            style={{ animationDelay: `${(i % 3) * 70}ms` }}
            className={`blog-card group min-w-0 ${i === 0 ? 'col-span-full grid items-center gap-7 border-b border-green/20 pb-12 md:grid-cols-[1.25fr_1fr] lg:gap-14' : ''}`}
          >
            <Cover post={post} featured={i === 0} />
            <div className={i === 0 ? '' : 'mt-6'}>
              <Byline post={post} />
              <h2
                className={`mt-3 font-serif font-semibold leading-tight group-hover:text-maroon ${i === 0 ? 'text-4xl lg:text-5xl' : 'text-3xl'}`}
              >
                {post.title}
              </h2>
              {post.excerpt && (
                <p className="mt-4 line-clamp-3 text-sm leading-7 text-ink/70">{post.excerpt}</p>
              )}
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-maroon">
                Read article{' '}
                <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </div>
      <div className="py-10 text-center text-sm text-green-dark" role="status">
        {loading ? (
          'Loading posts…'
        ) : error ? (
          <>
            {error}{' '}
            <button className="underline" onClick={retry}>
              Retry
            </button>
          </>
        ) : !posts.length ? (
          <>
            <BookOpen className="mx-auto mb-4" />
            No posts have been published yet.
          </>
        ) : (
          more && (
            <button className="rounded-full border border-green px-7 py-3" onClick={loadMore}>
              More articles
            </button>
          )
        )}
      </div>
    </div>
  );
}

function Article({ slug }: { slug: string }) {
  const { post, loading, error } = usePost(slug);
  useEffect(() => {
    document.title = `${post?.title ?? 'Blog'} | Devas Unlimited`;
  }, [post]);
  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-10">
      <Link to="/blog" className="inline-flex items-center gap-2 text-sm text-maroon">
        <ArrowLeft size={16} /> All posts
      </Link>
      {!post ? (
        <p role="status" className="py-16 text-center">
          {loading ? 'Loading article…' : error || 'This article is not available.'}
        </p>
      ) : (
        <article className="screen-enter pb-16">
          <header className="mx-auto max-w-3xl py-10 text-center">
            <Byline post={post} />
            <h1 className="mt-4 font-serif text-4xl font-semibold leading-tight text-green-dark sm:text-6xl">
              {post.title}
            </h1>
            {post.excerpt && <p className="mt-6 font-serif text-2xl italic text-ink/75">{post.excerpt}</p>}
          </header>
          {post.cover_url && <Cover post={post} featured />}
          <ArticleBody body={post.body} />
          <Link
            to="/blog"
            className="mx-auto mt-14 flex w-fit items-center gap-2 rounded-full bg-maroon px-7 py-3 text-sm text-white"
          >
            Explore more posts <ArrowRight size={16} />
          </Link>
        </article>
      )}
    </div>
  );
}
