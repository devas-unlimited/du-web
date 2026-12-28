import { Compass, HeartHandshake, Flower2, Sparkle } from 'lucide-react';
import data from '@/content/whyUs.json';
import { GoldParticles } from '@/components/motion/Primitives';

const iconMap = { compass: Compass, heart: HeartHandshake, lotus: Flower2 } as const;

export default function WhyUs() {
  return (
    <section id="why-us" className="relative overflow-hidden bg-green-dark py-24 text-white sm:py-32">
      <GoldParticles count={12} />
      <div aria-hidden className="pointer-events-none absolute -left-32 top-0 h-[26rem] w-[26rem] rounded-full bg-green/60 blur-[110px]" />
      <div aria-hidden className="pointer-events-none absolute -right-32 bottom-0 h-[26rem] w-[26rem] rounded-full bg-gold/10 blur-[110px]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div data-reveal="fade" className="mb-16 max-w-2xl">
          <p className="mb-4 inline-flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.3em] text-gold">
            <span className="h-px w-10 bg-gold/60" /> The difference
          </p>
          <h2 className="font-serif text-4xl font-medium leading-tight sm:text-5xl lg:text-6xl">{data.title}</h2>
          <p className="mt-5 text-sm leading-relaxed text-white/70 sm:text-base">{data.subtitle}</p>
        </div>

        <div className="grid min-w-0 gap-5 md:grid-cols-2 lg:grid-cols-12">
          {data.pillars.map((pillar, i) => {
            const Icon = iconMap[pillar.icon as keyof typeof iconMap];
            const spans = [
              'min-h-[20rem] lg:col-span-7 lg:row-span-2',
              'min-h-[15rem] lg:col-span-5',
              'min-h-[15rem] lg:col-span-5',
            ];
            return (
              <article
                key={pillar.title}
                data-reveal="scale"
                data-reveal-delay={i * 0.08}
                className={`group relative min-w-0 overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.06] p-8 backdrop-blur-md transition-colors duration-500 hover:border-gold/40 hover:bg-white/[0.09] sm:p-10 ${spans[i]}`}
              >
                <Icon className="absolute -bottom-6 -right-6 h-32 w-32 text-white/[0.05] transition-all duration-700 group-hover:scale-110 group-hover:text-gold/10" />
                <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-gold ring-1 ring-gold/30 transition-transform duration-500 group-hover:scale-110">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="relative mt-6 font-serif text-2xl font-semibold sm:text-3xl">{pillar.title}</h3>
                <p className="relative mt-3 max-w-md text-sm leading-relaxed text-white/70">{pillar.description}</p>
              </article>
            );
          })}

          <div
            data-reveal="scale"
            data-reveal-delay="0.24"
            className="relative hidden min-h-[15rem] min-w-0 overflow-hidden rounded-[2rem] border border-gold/25 bg-gradient-to-br from-gold/20 via-transparent to-transparent p-8 lg:col-span-5 lg:flex lg:flex-col lg:justify-end"
          >
            <Sparkle className="h-6 w-6 text-gold" />
            <p className="mt-4 max-w-sm font-serif text-xl font-medium leading-snug text-white/90">
              Guidance that stays with you, long after the session ends.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
