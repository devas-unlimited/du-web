import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination } from 'swiper/modules';
import { Quote } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/pagination';
import data from '@/content/testimonials.json';

export default function Testimonials() {
  return (
    <section id="testimonials" className="relative overflow-hidden bg-ivory py-24 sm:py-32">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-96 w-[60rem] -translate-x-1/2 rounded-full bg-gold/10 blur-[130px]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div data-reveal="fade" className="mx-auto mb-16 max-w-2xl text-center">
          <p className="mb-4 inline-flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.3em] text-maroon">
            <span className="h-px w-10 bg-maroon/50" /> Kind words
          </p>
          <h2 className="font-serif text-4xl font-medium leading-tight text-ink sm:text-5xl lg:text-6xl">
            {data.title}
          </h2>
          <p className="mt-5 text-sm leading-relaxed text-ink/60 sm:text-base">{data.subtitle}</p>
        </div>

        <div data-reveal="up">
          <Swiper
            modules={[Autoplay, Pagination]}
            autoplay={{ delay: 5000, disableOnInteraction: false }}
            pagination={{ clickable: true }}
            loop
            speed={900}
            spaceBetween={24}
            slidesPerView={1}
            breakpoints={{ 768: { slidesPerView: 2 }, 1280: { slidesPerView: 3 } }}
            className="testimonial-swiper pb-14"
          >
            {data.items.map((item) => (
              <SwiperSlide key={item.id} className="h-auto">
                <figure className="group flex h-full flex-col rounded-[2rem] border border-black/[0.04] bg-white p-8 shadow-card transition-all duration-500 hover:-translate-y-1.5 hover:shadow-cardHover sm:p-9">
                  <Quote className="h-7 w-7 text-gold transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110" />
                  <blockquote className="mt-5 flex-1 text-sm leading-loose text-ink/75">
                    {item.quote}
                  </blockquote>
                  <figcaption className="mt-7 flex items-center gap-4 border-t border-black/5 pt-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-maroon to-maroon-dark font-serif text-lg font-semibold text-white">
                      {item.author.charAt(0)}
                    </span>
                    <span>
                      <span className="block text-sm font-medium text-ink">{item.author}</span>
                      <span className="block text-xs text-green">Walked the path with us</span>
                    </span>
                  </figcaption>
                </figure>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
}
