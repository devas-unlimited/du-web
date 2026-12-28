import { Link } from 'react-router-dom';
import { useRef } from 'react';
import data from '@/content/finalCta.json';
import { Magnetic, GoldParticles } from '@/components/motion/Primitives';
import { useAccountLabel } from '@/hooks/useAccount';

export default function FinalCta() {
  const imgRef = useRef<HTMLImageElement>(null);
  const accountLabel = useAccountLabel();

  return (
    <section id="contact" className="relative overflow-hidden py-28 sm:py-40">
      <img
        ref={imgRef}
        src={data.backgroundImage}
        alt=""
        aria-hidden
        data-parallax="0.25"
        className="absolute inset-0 h-[130%] w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-green-dark/90 via-ink/80 to-maroon-dark/85" />
      <GoldParticles count={20} />

      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
        <div data-reveal="scale">
          <img
            src={data.logo}
            alt="Devas Unlimited Logo"
            className="mx-auto h-24 w-auto rounded-full bg-white/95 p-2 shadow-cardHover ring-1 ring-gold/50 sm:h-28"
          />
        </div>
        <h2
          data-reveal="up"
          className="mt-10 font-serif text-4xl font-medium leading-tight text-white sm:text-5xl lg:text-6xl"
        >
          {data.title}
        </h2>
        <p
          data-reveal="up"
          data-reveal-delay="0.12"
          className="mx-auto mt-6 max-w-2xl text-sm font-light leading-relaxed text-white/80 sm:text-base"
        >
          {data.subtitle}
        </p>
        <div
          data-reveal="up"
          data-reveal-delay="0.2"
          className="mt-11 flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <Magnetic>
            <Link
              to="/account"
              className="inline-flex w-full items-center justify-center rounded-full bg-gold px-10 py-4 text-sm font-semibold text-ink shadow-cardHover transition-colors duration-300 hover:bg-gold-light sm:w-auto"
            >
              {accountLabel}
            </Link>
          </Magnetic>
          <Magnetic>
            <Link
              to={data.secondaryCta.href}
              className="inline-flex w-full items-center justify-center rounded-full border border-white/60 px-10 py-4 text-sm font-medium text-white backdrop-blur-sm transition-all duration-300 hover:border-white hover:bg-white/10 sm:w-auto"
            >
              {data.secondaryCta.label}
            </Link>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}
