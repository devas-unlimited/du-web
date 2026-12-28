import { ArrowUpRight, CalendarDays, Monitor, MapPin, UserRound } from 'lucide-react';
import type { Offer } from '@/lib/catalog';
import { Link } from 'react-router-dom';

export default function OfferCard({ offer, label }: { offer: Offer; label?: string }) {
  const mode = offer.delivery_mode.toLowerCase();
  const ModeIcon = mode.includes('online') ? Monitor : mode.includes('offline') ? MapPin : CalendarDays;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[2rem] border border-black/[0.06] bg-white shadow-card transition-all duration-500 hover:-translate-y-1.5 hover:shadow-cardHover">
      {offer.image_url ? (
        <div className="aspect-[16/10] overflow-hidden bg-cream">
          <img
            src={offer.image_url}
            alt={offer.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </div>
      ) : (
        <div className="relative grid h-40 place-items-center overflow-hidden bg-gradient-to-br from-green to-green-dark text-gold-light group-even:from-maroon-light group-even:to-maroon-dark">
          <svg
            aria-hidden
            viewBox="-120 -120 240 240"
            className="absolute w-64 transition-transform duration-700 group-hover:rotate-12"
            fill="none"
            stroke="currentColor"
            strokeWidth=".65"
          >
            {[28, 58, 89, 94, 113].map((r) => (
              <circle key={r} r={r} opacity=".6" />
            ))}
            {Array.from({ length: 16 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 22.5})`}>
                <path d="M0 15 Q-30 47 0 87 Q30 47 0 15 M0 25 Q-15 47 0 74 Q15 47 0 25 M0 96 L4 104 L0 112 L-4 104 Z" />
                <circle cy="8" r="2" fill="currentColor" />
              </g>
            ))}
          </svg>
        </div>
      )}
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <p className="text-xs font-medium uppercase tracking-widest text-maroon">{label}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-green">
          <span className="inline-flex items-center gap-1.5">
            <ModeIcon className="h-3.5 w-3.5" />
            {offer.delivery_mode}
          </span>
          {offer.audience && (
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="h-3.5 w-3.5" />
              {offer.audience}
            </span>
          )}
        </div>
        <h3 className="mt-4 font-serif text-2xl font-semibold leading-tight text-ink">{offer.title}</h3>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-ink/60">
          {offer.summary || offer.description}
        </p>
        <Link
          to={`/what-we-offer/${offer.slug}`}
          aria-label={`Learn More: ${offer.title}`}
          className="group/link mt-6 inline-flex items-center gap-2 self-start text-sm font-semibold text-maroon"
        >
          Learn More{' '}
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}
