import { Check, Clock3, Monitor, Music } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ShopCategory, ShopRecording } from '@/lib/shop';
import { formatDuration } from '@/lib/shop';
import { parseDetailSections } from '@/lib/catalog';
import site from '@/content/site.json';

export default function ShopDetail({
  recording,
  category,
}: {
  recording: ShopRecording;
  category?: ShopCategory;
}) {
  const buy = recording.buy_url?.startsWith('https://')
    ? recording.buy_url
    : `mailto:${site.footer.email}?subject=${encodeURIComponent(`Purchase: ${recording.title}`)}`;
  const sections = parseDetailSections(recording.details);
  const MediaIcon = recording.media_type === 'Audio' ? Music : Monitor;

  return (
    <main key={recording.id} className="screen-enter bg-ivory pt-16">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap gap-2 text-sm text-maroon">
          <Link to="/">Home</Link> /
          <Link to={category ? `/shop?category=${category.slug}` : '/shop'}>Shop</Link> /
          <span className="text-ink">{recording.title}</span>
        </nav>

        <div className="overflow-hidden rounded-[2rem] bg-white shadow-cardHover">
          {recording.image_url && (
            <img src={recording.image_url} alt={recording.title} className="h-56 w-full object-cover sm:h-80" />
          )}
          <div className="p-7 sm:p-12">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.25em] text-maroon">
              {category?.name ?? 'Digital Recording'}
            </p>
            <h1 className="mt-4 max-w-3xl font-serif text-4xl font-medium leading-tight text-ink sm:text-6xl">
              {recording.title}
            </h1>
            {recording.subtitle && (
              <p className="mt-3 font-serif text-2xl text-green sm:text-3xl">{recording.subtitle}</p>
            )}
            <p className="mt-5 max-w-3xl text-base leading-relaxed text-ink/65 sm:text-lg">
              {recording.summary}
            </p>

            <div className="mt-9 grid gap-3 border-y border-black/10 py-5 sm:grid-cols-2 lg:grid-cols-4">
              <Info icon={MediaIcon} label="Format" value={recording.media_type} />
              <Info
                icon={Clock3}
                label="Duration"
                value={formatDuration(recording.duration_minutes) || 'Details on request'}
              />
              <Info icon={Check} label="Access" value="Instant download after purchase" />
            </div>

            <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
              <div className="flex flex-wrap items-baseline gap-4">
                {recording.price_inr && (
                  <span className="font-serif text-4xl font-semibold text-green">{recording.price_inr}</span>
                )}
                {recording.price_usd && (
                  <span className="text-lg text-ink/60">{recording.price_usd}</span>
                )}
                {!recording.price_inr && !recording.price_usd && (
                  <span className="font-serif text-3xl font-semibold text-green">Price on request</span>
                )}
              </div>
              <a
                href={buy}
                className="inline-flex rounded-full bg-maroon px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-maroon-dark"
              >
                Buy this recording
              </a>
            </div>

            {recording.about && (
              <section className="mt-14">
                <h2 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">About this recording</h2>
                <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-loose text-ink/70 sm:text-base">
                  {recording.about}
                </p>
              </section>
            )}

            <div className="mt-12 space-y-12">
              {sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">{section.heading}</h2>
                  {section.body && (
                    <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-loose text-ink/70 sm:text-base">
                      {section.body}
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
