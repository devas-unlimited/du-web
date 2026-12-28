import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/** Staggered line-by-line serif reveal. */
export function RevealLines({
  lines,
  className = '',
  lineClassName = 'overflow-hidden',
  delay = 0,
  as: Tag = 'h2',
}: {
  lines: ReactNode[];
  className?: string;
  lineClassName?: string;
  delay?: number;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
}) {
  const reduce = useReducedMotion();
  const MotionTag = motion[Tag];
  return (
    <MotionTag
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.6 }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: reduce ? 0 : 0.12, delayChildren: delay } },
      }}
    >
      {lines.map((line, i) => (
        <span key={i} className={`block ${lineClassName}`}>
          <motion.span
            className="block will-change-transform"
            variants={{
              hidden: { y: reduce ? 0 : '110%' },
              show: {
                y: 0,
                transition: { duration: reduce ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] },
              },
            }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}

/** Gentle 3D tilt on pointer move (desktop, motion-safe only). */
export function TiltCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    if (window.matchMedia('(hover: none)').matches) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(1000px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateZ(0)`;
    };
    const onLeave = () => {
      el.style.transform = 'perspective(1000px) rotateY(0deg) rotateX(0deg)';
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [reduce]);

  return (
    <div
      ref={ref}
      className={`transition-transform duration-300 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

/** Magnetic hover effect for buttons (desktop, motion-safe only). */
export function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    if (window.matchMedia('(hover: none)').matches) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.25;
      const y = (e.clientY - r.top - r.height / 2) * 0.25;
      el.style.transform = `translate(${x}px, ${y}px)`;
    };
    const onLeave = () => {
      el.style.transform = 'translate(0, 0)';
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [reduce]);

  return (
    <span ref={ref} className="inline-block will-change-transform transition-transform duration-300 ease-out">
      {children}
    </span>
  );
}

/** Slow drifting golden particles. Pure CSS animation, GPU-friendly. */
export function GoldParticles({ count = 18, className = '' }: { count?: number; className?: string }) {
  const [seeds, setSeeds] = useState<{ left: number; top: number; size: number; dur: number; delay: number; drift: number }[]>([]);
  useEffect(() => {
    setSeeds(
      Array.from({ length: count }, (_, i) => ({
        left: (i * 53 + 11) % 100,
        top: (i * 37 + 7) % 100,
        size: 2 + ((i * 7) % 4),
        dur: 9 + ((i * 13) % 10),
        delay: (i * 1.7) % 8,
        drift: ((i * 29) % 60) - 30,
      })),
    );
  }, [count]);

  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {seeds.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-gold/50 blur-[1px]"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            animation: `floatGold ${s.dur}s ease-in-out ${s.delay}s infinite alternate`,
            ['--drift' as string]: `${s.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

/** Animated gradient border wrapper. */
export function GradientBorder({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`gradient-border p-px ${className}`}>
      <div className="h-full w-full rounded-[inherit] bg-white">{children}</div>
    </div>
  );
}
