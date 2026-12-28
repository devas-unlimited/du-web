import { motion } from 'framer-motion';
import { Gem, Sparkles, ArrowRight, Tag } from 'lucide-react';
import data from '@/content/sacredPairing.json';
import crystals from '@/content/crystals.json';
import { TiltCard, Magnetic } from '@/components/motion/Primitives';

const iconMap = { gem: Gem, sparkles: Sparkles } as const;

export default function SacredPairing() {
  return (
    <section id="sacred-pairing" className="relative overflow-hidden bg-ivory py-24 sm:py-32">
      {/* soft ambient blobs */}
      <div aria-hidden className="pointer-events-none absolute -left-40 top-20 h-[30rem] w-[30rem] rounded-full bg-gold/15 blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute -right-40 bottom-10 h-[30rem] w-[30rem] rounded-full bg-green/10 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        {/* Section heading */}
        <div data-reveal="fade" className="mb-16 max-w-3xl">
          <p className="mb-4 inline-flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.3em] text-maroon">
            <span className="h-px w-10 bg-maroon/50" /> The Collection
          </p>
          <h2 className="font-serif text-4xl font-medium leading-tight text-ink sm:text-5xl lg:text-6xl">
            The <em className="text-maroon">{data.titleAccent}</em> Collection
          </h2>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink/60 sm:text-base">{data.subtitle}</p>
        </div>

        {/* Offer banner — slim gold ribbon */}
        <div data-reveal="up" className="mb-16">
          <div className="gradient-border rounded-full">
            <div className="flex flex-col items-start gap-3 rounded-full bg-white px-6 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-8">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-maroon text-gold">
                <Tag className="h-4 w-4" />
              </span>
              <p className="text-xs leading-relaxed text-ink/80 sm:text-sm">{data.offerBanner}</p>
            </div>
          </div>
        </div>

        {/* Immersive split screen: sticky crystal imagery left, story cards right */}
        <div className="grid gap-14 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
          {/* Left: floating crystal stack */}
          <div className="relative order-2 lg:order-1">
            <div className="lg:sticky lg:top-32">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <motion.div
                  data-reveal="mask"
                  className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] shadow-cardHover"
                >
                  <img
                    src={crystals[0].image}
                    alt={crystals[0].name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/40 via-transparent to-transparent" />
                  <div className="absolute bottom-6 left-6 right-6">
                    <p className="font-serif text-2xl font-semibold text-white">{crystals[0].name}</p>
                    <p className="mt-1 text-xs text-white/80">{crystals[0].description}</p>
                  </div>
                </motion.div>

                {/* floating small card */}
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute -bottom-10 -right-4 w-44 sm:-right-10 sm:w-56"
                  style={{ animation: 'floatSoft 6s ease-in-out infinite alternate' }}
                >
                  <div className="overflow-hidden rounded-3xl border-4 border-white shadow-cardHover">
                    <img src={crystals[1].image} alt={crystals[1].name} loading="lazy" className="aspect-square w-full object-cover" />
                    <div className="bg-white p-3">
                      <p className="text-[0.7rem] font-semibold text-green">{crystals[1].name}</p>
                    </div>
                  </div>
                </motion.div>

                {/* floating badge */}
                <div
                  className="absolute -top-6 -left-3 rounded-2xl bg-white/85 px-5 py-3 shadow-card backdrop-blur-xl sm:-left-8"
                  style={{ animation: 'floatSoft 7s ease-in-out 1s infinite alternate' }}
                >
                  <p className="font-serif text-lg font-semibold leading-none text-maroon">₹100 off</p>
                  <p className="mt-1 text-[0.65rem] uppercase tracking-wider text-ink/60">paired crystals</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: editorial story */}
          <div className="order-1 space-y-8 lg:order-2 lg:pt-8">
            {data.features.map((feature, i) => {
              const Icon = iconMap[feature.icon as keyof typeof iconMap];
              return (
                <motion.div
                  key={feature.title}
                  data-reveal={i === 0 ? 'up' : 'right'}
                  data-reveal-delay={i * 0.1}
                >
                  <TiltCard className="rounded-[2rem]">
                    <article className="group rounded-[2rem] bg-white p-8 shadow-card transition-shadow duration-500 hover:shadow-cardHover sm:p-10">
                      <div className="flex items-start gap-5">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-green transition-all duration-500 group-hover:rotate-6 group-hover:bg-green group-hover:text-white">
                          <Icon className="h-5 w-5" />
                        </span>
                        <div>
                          <h3 className="font-serif text-2xl font-semibold leading-snug text-ink sm:text-3xl">
                            {feature.title}
                          </h3>
                          <p className="mt-3 text-sm leading-relaxed text-ink/60">{feature.description}</p>
                        </div>
                      </div>
                    </article>
                  </TiltCard>
                </motion.div>
              );
            })}

            <div data-reveal="up" className="pt-4">
              <Magnetic>
                <a
                  href={data.cta.href}
                  className="group inline-flex items-center gap-3 rounded-full bg-ink px-8 py-4 text-sm font-semibold text-white shadow-card transition-all duration-300 hover:bg-maroon"
                >
                  {data.cta.label}
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </a>
              </Magnetic>
              <p className="mt-4 text-xs text-ink/50">{data.ctaNote}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
