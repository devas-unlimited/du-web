import { Clock, Facebook, Instagram, Mail, MapPin, Phone, Youtube, MessageCircle, ArrowUp, Heart } from 'lucide-react';
import site from '@/content/site.json';
import { Link } from 'react-router-dom';

const socialIcons = {
  facebook: Facebook,
  instagram: Instagram,
  youtube: Youtube,
  whatsapp: MessageCircle,
} as const;

export default function Footer() {
  const { footer } = site;
  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[50rem] -translate-x-1/2 rounded-full bg-maroon/20 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-20 sm:px-6 sm:pt-24">
        {/* top row: brand + newsletter-like CTA */}
        <div data-reveal="fade" className="flex flex-col justify-between gap-10 border-b border-white/10 pb-14 lg:flex-row lg:items-center">
          <div className="max-w-md">
            <Link to="/" className="inline-flex items-center gap-4">
              <img src={site.logo} alt="Devas Unlimited" className="h-14 w-auto rounded-full bg-white/95 p-1.5" />
              <span className="font-serif text-2xl font-semibold">Devas Unlimited</span>
            </Link>
            <p className="mt-5 text-sm leading-relaxed text-white/60">{footer.blurb}</p>
          </div>
          <a
            href={site.topBar.whatsapp.href}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-3 self-start rounded-full border border-white/15 px-7 py-3.5 text-sm font-medium transition-all duration-300 hover:border-gold/60 hover:bg-white/5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green transition-transform duration-300 group-hover:scale-110">
              <MessageCircle className="h-4 w-4" />
            </span>
            Begin a conversation on WhatsApp
            <ArrowUp className="h-4 w-4 -rotate-45 text-gold transition-transform duration-300 group-hover:-translate-y-0.5" />
          </a>
        </div>

        {/* columns */}
        <div className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-4">
          <div data-reveal="up">
            <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-gold">Explore</h3>
            <ul className="mt-6 space-y-3.5">
              {footer.quickLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="group inline-flex items-center gap-2 text-sm text-white/65 transition-colors duration-300 hover:text-white"
                  >
                    <span className="h-px w-0 bg-gold transition-all duration-300 group-hover:w-4" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div data-reveal="up" data-reveal-delay="0.08">
            <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-gold">Contact</h3>
            <ul className="mt-6 space-y-4 text-sm text-white/65">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold/80" />
                <span>{footer.address}</span>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold/80" />
                <a href={`tel:${footer.phone.replace(/\s/g, '')}`} className="transition-colors hover:text-white">
                  {footer.phone}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold/80" />
                <a href={`mailto:${footer.email}`} className="transition-colors hover:text-white">
                  {footer.email}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold/80" />
                <span>{footer.hours}</span>
              </li>
            </ul>
          </div>

          <div data-reveal="up" data-reveal-delay="0.16">
            <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-gold">Visit</h3>
            <p className="mt-6 text-sm leading-relaxed text-white/60">
              Sessions, retreats and crystal offerings are available by appointment. Reach out and we will guide you
              through the next steps.
            </p>
            <p className="mt-5 font-serif text-lg italic text-white/80">{footer.hours}</p>
          </div>

          <div data-reveal="up" data-reveal-delay="0.24">
            <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-gold">Follow</h3>
            <div className="mt-6 flex gap-3">
              {footer.social.map((s) => {
                const Icon = socialIcons[s.icon as keyof typeof socialIcons];
                return (
                  <a
                    key={s.name}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={s.name}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white/70 transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:bg-gold hover:text-ink"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
            <p className="mt-6 text-xs leading-relaxed text-white/40">
              New retreats, crystal collections and announcements — shared first with our community.
            </p>
          </div>
        </div>

        {/* bottom bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-xs text-white/40">© {new Date().getFullYear()} Devas Unlimited. All rights reserved.</p>
          <p className="inline-flex items-center gap-1.5 text-xs text-white/40">
            Crafted with <Heart className="h-3 w-3 text-maroon-light" /> and pure intention
          </p>
          <a
            href="#"
            aria-label="Back to top"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/60 transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:text-gold"
          >
            <ArrowUp className="h-4 w-4" />
          </a>
        </div>
      </div>
    </footer>
  );
}
