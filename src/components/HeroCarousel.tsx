import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectFade, Pagination } from 'swiper/modules';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/effect-fade';
import 'swiper/css/pagination';
import slides from '@/content/hero.json';
import { GoldParticles } from '@/components/motion/Primitives';

export default function HeroCarousel() {
  const reduce = useReducedMotion();
  return (
    <section id="home" className="relative h-[100svh] min-h-[34rem] w-full overflow-hidden">
      <Swiper
        modules={[Autoplay, EffectFade, Pagination]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        autoplay={{ delay: 7000, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        loop
        speed={reduce ? 0 : 1400}
        className="hero-swiper h-full w-full"
      >
        {slides.map((slide) => (
          <SwiperSlide key={slide.id}>
            {({ isActive }) => (
              <div className="relative h-full w-full overflow-hidden">
                {/* Ken Burns slow zoom */}
                <motion.img
                  src={slide.image}
                  alt={slide.alt}
                  className="absolute inset-0 h-full w-full object-cover will-change-transform"
                  initial={false}
                  animate={isActive && !reduce ? { scale: 1.12 } : { scale: 1 }}
                  transition={isActive && !reduce ? { scale: { duration: 8.5, ease: 'linear' } } : { duration: 1 }}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-black/70" />
                <GoldParticles count={14} />

                <div className="relative z-10 flex h-full items-end pb-28 sm:items-center sm:pb-0">
                  <div className="mx-auto w-full max-w-7xl px-6 sm:px-10">
                    <motion.div
                      initial={false}
                      animate={isActive ? 'show' : 'hidden'}
                      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.14, delayChildren: 0.3 } } }}
                      className="max-w-3xl"
                    >
                      <motion.p
                        variants={{
                          hidden: { opacity: 0, y: 20 },
                          show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } },
                        }}
                        className="mb-5 inline-flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.3em] text-gold"
                      >
                        <span className="h-px w-10 bg-gold/70" />
                        Devas Unlimited
                      </motion.p>
                      <motion.h1
                        variants={{
                          hidden: { opacity: 0, y: 40 },
                          show: { opacity: 1, y: 0, transition: { duration: 1, ease: [0.22, 1, 0.36, 1] } },
                        }}
                        className="font-serif text-5xl font-medium leading-[1.05] text-white sm:text-6xl lg:text-7xl"
                      >
                        {slide.title}
                      </motion.h1>
                      <motion.p
                        variants={{
                          hidden: { opacity: 0, y: 24 },
                          show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } },
                        }}
                        className="mt-6 max-w-xl text-sm font-light leading-relaxed text-white/85 sm:text-base"
                      >
                        {slide.subtitle}
                      </motion.p>
                      <motion.div
                        variants={{
                          hidden: { opacity: 0, y: 20 },
                          show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } },
                        }}
                        className="mt-9 flex flex-wrap items-center gap-4"
                      >
                        <Link
                          to={slide.cta.href}
                          className="group inline-flex items-center gap-2 rounded-full bg-gold px-8 py-3.5 text-sm font-semibold text-ink shadow-cardHover transition-all duration-300 hover:bg-gold-light"
                        >
                          {slide.cta.label}
                          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </Link>
                        <a
                          href="#why-us"
                          className="inline-flex items-center rounded-full border border-white/50 px-8 py-3.5 text-sm font-medium text-white backdrop-blur-sm transition-all duration-300 hover:border-white hover:bg-white/10"
                        >
                          Our Story
                        </a>
                      </motion.div>
                    </motion.div>
                  </div>
                </div>
              </div>
            )}
          </SwiperSlide>
        ))}
      </Swiper>

    </section>
  );
}
