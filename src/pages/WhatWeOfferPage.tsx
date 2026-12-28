import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, Compass, Layers3, LoaderCircle, Sparkles } from 'lucide-react';
import OfferCard from '@/components/OfferCard';
import OfferDetail from '@/components/OfferDetail';
import { fetchCatalog, type Catalog } from '@/lib/catalog';
import hero from '@/content/hero.json';

const icons = { service: Sparkles, retreat: Compass, event: CalendarDays };

export default function WhatWeOfferPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [params, setParams] = useSearchParams();
  const activeType = params.get('category') || 'service';
  const slug = useLocation().pathname.split('/')[2];
  const selectedOffer = catalog?.offers.find((o) => o.slug === slug);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    fetchCatalog()
      .then((data) => {
        if (mounted) setCatalog(data);
      })
      .catch(() => {
        if (mounted) setError('We could not load the offerings right now. Please try again shortly.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const activeCategory =
    catalog?.categories.find((category) => category.category_type === activeType) ?? catalog?.categories[0];
  const activeGroups = useMemo(
    () => catalog?.groups.filter((group) => group.category_id === activeCategory?.id) ?? [],
    [catalog, activeCategory?.id],
  );
  const activeOffers = useMemo(
    () => catalog?.offers.filter((offer) => offer.category_id === activeCategory?.id) ?? [],
    [catalog, activeCategory?.id],
  );

  useEffect(() => {
    document.title = `${selectedOffer?.title ?? 'What We Offer'} | Devas Unlimited`;
  }, [selectedOffer]);

  if (slug) {
    if (loading) return <LoadingState />;
    if (selectedOffer)
      return (
        <OfferDetail
          offer={selectedOffer}
          category={catalog?.categories.find((c) => c.id === selectedOffer.category_id)}
        />
      );
    return (
      <main className="mx-auto min-h-screen max-w-xl pt-28 text-center">
        <ErrorState message={error || 'This offering is no longer available.'} />
        <Link className="text-maroon underline" to="/what-we-offer">
          Back to What We Offer
        </Link>
      </main>
    );
  }

  return (
    <div className="screen-enter min-h-screen bg-ivory">
      <header className="relative mt-16 overflow-hidden bg-green-dark px-4 pb-20 pt-16 text-white sm:px-6 sm:pb-24 sm:pt-20">
        <img src={hero[0].image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-green-dark via-green-dark/85 to-green-dark/20" />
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
            <span className="h-px w-10 bg-gold/70" /> What we hold space for
          </p>
          <h1 className="mt-6 max-w-4xl font-serif text-5xl font-medium leading-[0.98] sm:text-7xl lg:text-8xl">
            What We Offer
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
            Find personal guidance, join a retreat or practise together online.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="-mt-24 rounded-[2rem] border border-white/20 bg-white/90 p-2 shadow-cardHover backdrop-blur-xl sm:-mt-28 sm:p-3">
          <div className="grid grid-flow-col auto-cols-fr gap-1">
            {catalog?.categories.map((tab) => {
              const Icon = icons[tab.category_type];
              const isActive = activeCategory?.id === tab.id;
              return (
                <button
                  key={tab.id}
                  aria-pressed={isActive}
                  type="button"
                  onClick={() => {
                    setParams({ category: tab.category_type }, { replace: true, preventScrollReset: true });
                  }}
                  className={`group flex items-center justify-center rounded-[1.5rem] py-3 transition-colors sm:justify-between sm:px-7 sm:py-5 ${isActive ? 'bg-maroon text-white shadow-card' : 'text-ink/75 hover:bg-cream hover:text-ink'}`}
                >
                  <span className="flex flex-col items-center gap-1 sm:flex-row sm:gap-3">
                    <Icon className={`h-5 w-5 ${isActive ? 'text-gold' : 'text-green'}`} />
                    <span className="font-serif text-lg font-semibold sm:text-2xl">{tab.name}</span>
                  </span>
                  <ArrowRight
                    className={`hidden h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 md:block ${isActive ? 'text-gold' : ''}`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {loading && <LoadingState />}
        {!loading && error && <ErrorState message={error} />}
        {!loading && !error && catalog && (
          <div key={activeType} className="screen-enter mt-10">
            <div className="mb-10 text-center">
              <h2 className="sr-only">{activeCategory?.name}</h2>
              <p className="text-sm leading-relaxed text-ink/75 sm:text-base">
                {activeCategory?.description}
              </p>
            </div>

            {activeGroups.length > 0 && (
              <div className="space-y-16">
                {activeGroups.map((group) => {
                  const groupOffers = activeOffers.filter((offer) => offer.service_group_id === group.id);
                  if (!groupOffers.length && activeCategory?.category_type !== 'service') return null;
                  return (
                    <section key={group.id}>
                      <div className="mb-7 flex items-end justify-between gap-6 border-b border-black/10 pb-5">
                        <div>
                          <div className="flex items-center gap-3">
                            <Layers3 className="h-4 w-4 text-gold-dark" />
                            <h3 className="font-serif text-3xl font-semibold text-green sm:text-4xl">
                              {group.name}
                            </h3>
                          </div>
                          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/55">
                            {group.description}
                          </p>
                        </div>
                        <span className="hidden text-xs uppercase tracking-[0.2em] text-ink/35 sm:block">
                          {groupOffers.length} {groupOffers.length === 1 ? 'offering' : 'offerings'}
                        </span>
                      </div>
                      {groupOffers.length > 0 ? (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                          {groupOffers.map((offer) => (
                            <OfferCard key={offer.id} offer={offer} label={group.name} />
                          ))}
                        </div>
                      ) : (
                        <EmptyGroup />
                      )}
                    </section>
                  );
                })}
              </div>
            )}
            {activeOffers.some((o) => !o.service_group_id) && (
              <section className="mt-12">
                {activeOffers.some((o) => o.service_group_id) && (
                  <h3 className="mb-7 font-serif text-3xl font-semibold text-green">
                    Other {activeCategory?.name}
                  </h3>
                )}
                <div className="grid gap-6 md:grid-cols-2">
                  {activeOffers
                    .filter((o) => !o.service_group_id)
                    .map((offer) => (
                      <OfferCard key={offer.id} offer={offer} label={activeCategory?.name} />
                    ))}
                </div>
              </section>
            )}
            {!activeOffers.length &&
              (!activeGroups.length || activeCategory?.category_type !== 'service') && (
                <p>No offerings available right now.</p>
              )}
          </div>
        )}
      </main>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-[20rem] items-center justify-center">
      <LoaderCircle className="h-8 w-8 animate-spin text-maroon" aria-label="Loading offers" />
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="mt-16 rounded-3xl border border-maroon/15 bg-maroon-50 p-8 text-center text-sm text-maroon">
      {message}
    </div>
  );
}

function EmptyGroup() {
  return (
    <div className="rounded-3xl border border-dashed border-black/10 bg-white/50 px-6 py-8 text-sm text-ink/55">
      Personalised sessions in this area are being prepared. Please contact us to explore what may be
      available for you.
    </div>
  );
}
