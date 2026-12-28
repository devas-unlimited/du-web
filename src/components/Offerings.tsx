import { ArrowUpRight } from 'lucide-react';
import offerings from '@/content/offerings.json';
import { Link } from 'react-router-dom';

export default function Offerings() {
  return (
    <section id="offerings" className="relative bg-white py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div data-reveal="fade" className="mb-16 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="mb-4 inline-flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.3em] text-green">
              <span className="h-px w-10 bg-green/50" /> What we hold space for
            </p>
            <h2 className="font-serif text-4xl font-medium leading-tight text-ink sm:text-5xl lg:text-6xl">
              Our Offerings
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink/60">
            Sacred spaces, personalized guidance and crystals curated with pure intention — each one a doorway inward.
          </p>
        </div>

        {/* Asymmetric editorial grid */}
        <div className="grid gap-6 md:grid-cols-12">
          {offerings.map((item, i) => {
            const spans = [
              'md:col-span-7 aspect-[16/11]',
              'md:col-span-5 aspect-[4/5] md:mt-24',
              'md:col-span-12 aspect-[21/9] md:aspect-[21/8]',
            ];
            const heights = ['h-[26rem]', 'h-[26rem]', 'h-[22rem]'];
            return (
              <Link
                to={item.href}
                key={item.id}
                data-reveal={i === 1 ? 'right' : i === 2 ? 'up' : 'left'}
                className={`group relative overflow-hidden rounded-[2rem] shadow-card transition-shadow duration-500 hover:shadow-cardHover ${spans[i]}`}
              >
                <div className={`relative h-full w-full ${heights[i]} md:h-full`}>
                  <img
                    src={item.image}
                    alt={item.alt}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent opacity-90 transition-opacity duration-500 group-hover:opacity-100" />

                  {/* number tag */}
                  <span className="absolute right-6 top-6 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 font-serif text-sm text-white backdrop-blur-md">
                    0{i + 1}
                  </span>

                  <div className="absolute inset-x-0 bottom-0 p-7 sm:p-9">
                    <h3 className="font-serif text-3xl font-semibold text-white sm:text-4xl">{item.title}</h3>
                    <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-out group-hover:grid-rows-[1fr]">
                      <div className="overflow-hidden">
                        <p className="max-w-md pt-3 text-sm leading-relaxed text-white/85">{item.description}</p>
                      </div>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-gold">
                      Discover
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
