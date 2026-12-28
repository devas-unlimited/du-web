import { useEffect } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, ChevronDown, LoaderCircle, PlayCircle } from 'lucide-react';
import ShopDetail from '@/components/ShopDetail';
import { formatDuration, purchaseLink, useShop, type ShopRecording } from '@/lib/shop';
import site from '@/content/site.json';

export default function ShopPage() {
  const { shop, loading, error, retry } = useShop();
  const [params, setParams] = useSearchParams();
  const activeKey = shop?.categories.find((c) => c.slug === params.get('category'))?.slug ?? null;
  const slug = useLocation().pathname.split('/')[2];
  const selected = shop?.recordings.find((r) => r.slug === slug);

  useEffect(() => {
    document.title = `${selected?.title ?? 'Shop'} | Devas Unlimited`;
  }, [selected]);

  if (slug) {
    if (loading) return <LoadingState />;
    if (selected)
      return (
        <ShopDetail
          recording={selected}
          category={shop?.categories.find((c) => c.id === selected.category_id)}
        />
      );
    return (
      <main className="mx-auto min-h-screen max-w-xl pt-28 text-center">
        <div className="rounded-3xl border border-maroon/15 bg-maroon-50 p-8 text-sm text-maroon">
          {error || 'This recording is no longer available.'}
        </div>
        <Link className="mt-6 inline-block text-maroon underline" to="/shop">
          Back to Shop
        </Link>
      </main>
    );
  }

  return (
    <div className="screen-enter min-h-screen bg-ivory">
      <header className="relative mt-16 overflow-hidden bg-green-dark px-4 pb-20 pt-16 text-white sm:px-6 sm:pb-24 sm:pt-20">
        <div
          aria-hidden
          className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-green/60 blur-[100px]"
        />
        <div
          aria-hidden
          className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-gold/15 blur-[100px]"
        />
        <div className="relative mx-auto max-w-7xl">
          <p className="inline-flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.3em] text-gold">
            <span className="h-px w-10 bg-gold/70" /> Digital Recordings
          </p>
          <h1 className="mt-6 max-w-4xl font-serif text-5xl font-medium leading-[0.98] sm:text-7xl lg:text-8xl">
            Shop
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
            Guided recordings to support your practice, wherever you are.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        {!!shop?.categories.length && (
          <div className="-mt-24 rounded-[2rem] border border-white/20 bg-white/90 p-2 shadow-cardHover backdrop-blur-xl sm:-mt-28 sm:p-3">
            <div className="flex flex-wrap gap-1">
              {[{ id: 'all', name: 'All recordings', slug: null }, ...shop.categories].map((tab) => {
                const isActive = activeKey === tab.slug;
                return (
                  <button
                    key={tab.id}
                    aria-pressed={isActive}
                    type="button"
                    onClick={() =>
                      setParams(tab.slug ? { category: tab.slug } : {}, {
                        replace: true,
                        preventScrollReset: true,
                      })
                    }
                    className={`group flex min-w-0 flex-[1_1_5rem] items-center justify-center gap-2 rounded-[1.5rem] py-3 [overflow-wrap:anywhere] transition-colors sm:basis-48 sm:justify-between sm:px-7 sm:py-5 ${
                      isActive
                        ? 'bg-maroon text-white shadow-card'
                        : 'text-ink/75 hover:bg-cream hover:text-ink'
                    }`}
                  >
                    <span className="flex flex-col items-center gap-1 sm:flex-row sm:gap-3">
                      <PlayCircle
                        className={`h-5 w-5 ${isActive ? 'text-gold' : 'text-green'}`}
                        aria-hidden
                      />
                      <span className="font-serif text-lg font-semibold sm:text-2xl">{tab.name}</span>
                    </span>
                    <ArrowRight
                      className={`hidden h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 md:block ${
                        isActive ? 'text-gold' : ''
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {loading && <LoadingState />}
        {!loading && error && (
          <div className="mt-16 rounded-3xl border border-maroon/15 bg-maroon-50 p-8 text-center text-sm text-maroon">
            {error}{' '}
            <button className="underline" onClick={retry}>
              Retry
            </button>
          </div>
        )}
        {!loading && !error && shop && <RecordingGrid shop={shop} activeKey={activeKey} />}
      </main>
    </div>
  );
}

function RecordingGrid({
  shop,
  activeKey,
}: {
  shop: NonNullable<ReturnType<typeof useShop>['shop']>;
  activeKey: string | null;
}) {
  const activeCategory = shop.categories.find((c) => c.slug === activeKey);
  const recordings = shop.categories.flatMap((category) =>
    activeCategory && activeCategory.id !== category.id
      ? []
      : shop.recordings
          .filter((r) => r.category_id === category.id)
          .map((recording) => ({ recording, category })),
  );

  return (
    <div key={activeCategory?.id} className="screen-enter mt-10">
      {activeCategory && (
        <div className="mb-10 text-center">
          <h2 className="sr-only">{activeCategory?.name}</h2>
          <p className="text-sm leading-relaxed text-ink/75 sm:text-base">{activeCategory?.description}</p>
        </div>
      )}
      <div
        className={
          recordings.length === 1
            ? 'mx-auto max-w-5xl'
            : 'grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3'
        }
      >
        {recordings.map(({ recording, category }) => (
          <RecordingCard
            key={recording.id}
            recording={recording}
            category={category.name}
            featured={recordings.length === 1}
          />
        ))}
      </div>
      {!recordings.length && <p className="text-center text-sm text-ink/60">No recordings yet.</p>}
    </div>
  );
}

function RecordingCard({
  recording,
  category,
  featured,
}: {
  recording: ShopRecording;
  category: string;
  featured: boolean;
}) {
  const buy = purchaseLink(recording, site.footer.email);
  const path = `/shop/${recording.slug}`;
  return (
    <article
      className={`group overflow-hidden rounded-[2rem] border border-black/[.06] bg-white shadow-sm transition-shadow hover:shadow-cardHover [overflow-wrap:anywhere] ${featured ? 'md:grid md:grid-cols-[2fr_3fr]' : ''}`}
    >
      <Link
        to={path}
        aria-label={`View ${recording.title}`}
        className={`relative block min-h-52 overflow-hidden bg-cream ${featured ? 'md:min-h-96' : ''}`}
      >
        {recording.image_url ? (
          <img
            src={recording.image_url}
            alt={recording.title}
            className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-green-dark to-green text-white">
            <PlayCircle className="h-14 w-14 opacity-80" aria-hidden />
          </div>
        )}
        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-green-dark shadow-sm">
          {recording.media_type}
        </span>
        {recording.duration_minutes > 0 && (
          <span className="absolute bottom-4 right-4 rounded-full bg-ink/70 px-3 py-1 text-[11px] font-medium text-white">
            {formatDuration(recording.duration_minutes)}
          </span>
        )}
      </Link>
      <div className={`flex flex-col justify-center p-6 ${featured ? 'md:p-10' : ''}`}>
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-green">{category}</p>
        <h3
          className={`mt-3 font-serif font-semibold leading-tight text-ink ${featured ? 'text-4xl' : 'text-3xl'}`}
        >
          <Link to={path} className="hover:text-maroon">
            {recording.title}
          </Link>
        </h3>
        {recording.subtitle && <p className="mt-2 font-serif text-xl text-green">{recording.subtitle}</p>}
        {recording.summary && <p className="mt-3 text-sm leading-relaxed text-ink/70">{recording.summary}</p>}
        {recording.about && (
          <details className="group/about mt-5 text-sm">
            <summary className="flex cursor-pointer list-none items-center gap-1 font-medium text-maroon">
              <span className="group-open/about:hidden">Show details</span>
              <span className="hidden group-open/about:inline">Hide details</span>
              <ChevronDown size={16} className="group-open/about:rotate-180" />
            </summary>
            <div className="screen-enter mt-3 rounded-xl bg-cream p-4">
              <h4 className="font-semibold">About this recording</h4>
              <p className="mt-2 whitespace-pre-line leading-relaxed">{recording.about}</p>
            </div>
          </details>
        )}
        <Link to={path} className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-green">
          View recording <ArrowRight size={16} />
        </Link>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-black/[.06] pt-4">
          <span className="font-serif text-xl font-semibold text-green">{buy.price}</span>
          <a
            href={buy.href}
            className="rounded-full bg-maroon px-5 py-3 text-sm font-medium text-white hover:bg-maroon-dark"
          >
            {buy.label}
          </a>
        </div>
      </div>
    </article>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-[20rem] items-center justify-center">
      <LoaderCircle className="h-8 w-8 animate-spin text-maroon" aria-label="Loading recordings" />
    </div>
  );
}
