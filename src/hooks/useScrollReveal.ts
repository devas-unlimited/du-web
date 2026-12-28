import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * data-reveal="up" (default) | "fade" | "left" | "right" | "scale" | "mask"
 * data-reveal-delay="0.1"
 */
export function useScrollReveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set('[data-reveal]', { clearProps: 'all' });
      return;
    }
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        const kind = el.dataset.reveal || 'up';
        const delay = parseFloat(el.dataset.revealDelay || '0');
        const vars: gsap.TweenVars = {
          delay,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        };
        if (kind === 'mask') {
          gsap.set(el, { clipPath: 'inset(12% 6% 12% 6% round 2rem)', opacity: 0.001 });
          gsap.to(el, {
            ...vars,
            clipPath: 'inset(0% 0% 0% 0% round 2rem)',
            opacity: 1,
          });
        } else {
          const from: gsap.TweenVars =
            kind === 'fade'
              ? { opacity: 0 }
              : kind === 'left'
                ? { opacity: 0, x: -48 }
                : kind === 'right'
                  ? { opacity: 0, x: 48 }
                  : kind === 'scale'
                    ? { opacity: 0, scale: 0.92 }
                    : { opacity: 0, y: 42 };
          gsap.fromTo(el, from, { ...vars, opacity: 1, x: 0, y: 0, scale: 1 });
        }
      });

      // Parallax backgrounds: data-parallax="0.2"
      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
        const strength = parseFloat(el.dataset.parallax || '0.15');
        gsap.fromTo(
          el,
          { yPercent: -strength * 50 },
          {
            yPercent: strength * 50,
            ease: 'none',
            scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        );
      });
    });
    return () => ctx.revert();
  }, []);
}
