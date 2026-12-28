import { Check, Clock3, Globe2, MapPin, Monitor, UserRound } from 'lucide-react';
import type { Category, Offer } from '@/lib/catalog';
import site from '@/content/site.json';
import { Link } from 'react-router-dom';
import { categoryKey, parseDetailSections } from '@/lib/catalog';

export default function OfferDetail({ offer, category }: { offer: Offer; category?: Category }) {
  const register = offer.registration_url?.startsWith('https://')
    ? offer.registration_url
    : `mailto:${site.footer.email}?subject=${encodeURIComponent(`Registration: ${offer.title}`)}`;
  const sections = parseDetailSections(offer.details);
  const mode = offer.delivery_mode.toLowerCase();
  const ModeIcon = mode.includes('online') ? Monitor : mode.includes('offline') ? MapPin : Globe2;

  return (
    <main key={offer.id} className="screen-enter bg-ivory pt-16">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap gap-2 text-sm text-maroon">
          <Link to="/">Home</Link> /
          <Link to={category ? `/what-we-offer?category=${categoryKey(category)}` : '/what-we-offer'}>
            What We Offer
          </Link>{' '}
          /<span className="text-ink">{offer.title}</span>
        </nav>

        <div className="overflow-hidden rounded-[2rem] bg-white shadow-cardHover">
          {offer.image_url && (
            <img src={offer.image_url} alt={offer.title} className="h-56 w-full object-cover sm:h-80" />
          )}
          <div className="p-7 sm:p-12">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.25em] text-maroon">
              {category?.name}
            </p>
            <h1 className="mt-4 max-w-3xl font-serif text-4xl font-medium leading-tight text-ink sm:text-6xl">
              {offer.title}
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-relaxed text-ink/65 sm:text-lg">
              {offer.description || offer.summary}
            </p>

            <div className="mt-9 grid gap-3 border-y border-black/10 py-5 sm:grid-cols-2 lg:grid-cols-4">
              <Info icon={ModeIcon} label="Delivery Mode" value={offer.delivery_mode} />
              <Info icon={Clock3} label="Duration" value={offer.duration_text || 'Details on request'} />
              <Info icon={UserRound} label="For" value={offer.audience || 'Everyone'} />
              {offer.location && <Info icon={MapPin} label="Location" value={offer.location} />}
            </div>

            {(offer.domestic_price || offer.international_price) && (
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {offer.domestic_price && <Price label="Within India" value={offer.domestic_price} />}
                {offer.international_price && (
                  <Price label="International" value={offer.international_price} />
                )}
              </div>
            )}

            <div className="mt-8">
              <a
                href={register}
                className="inline-flex rounded-full bg-maroon px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-maroon-dark"
              >
                Register for the{' '}
                {category?.category_type === 'service'
                  ? 'Session'
                  : category?.category_type === 'retreat'
                    ? 'Retreat'
                    : 'Event'}
              </a>
            </div>

            <div className="mt-14 space-y-12">
              {sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
                    {section.heading}
                  </h2>
                  {section.body && (
                    <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-loose text-ink/70 sm:text-base">
                      {section.body
                        .replace(/\{domestic_price\}/g, () => offer.domestic_price)
                        .replace(/\{international_price\}/g, () => offer.international_price)}
                    </p>
                  )}
                  {section.bullets.length > 0 && (
                    <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                      {section.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-start gap-3 text-sm leading-relaxed text-ink/75"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-green" />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof Monitor; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" />
      <span>
        <span className="block text-[0.65rem] uppercase tracking-[0.18em] text-ink/45">{label}</span>
        <span className="mt-1 block text-sm text-ink/80">{value}</span>
      </span>
    </div>
  );
}

function Price({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-cream px-5 py-4">
      <span className="block text-xs uppercase tracking-[0.16em] text-ink/45">{label}</span>
      <span className="mt-1 block font-serif text-2xl font-semibold text-green">{value}</span>
    </div>
  );
}
