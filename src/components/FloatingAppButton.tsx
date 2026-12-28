import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Smartphone, X } from 'lucide-react';
import site from '@/content/site.json';

export default function FloatingAppButton() {
  const [expanded, setExpanded] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const t = setTimeout(() => setExpanded(true), 2500);
    const t2 = setTimeout(() => setExpanded(false), 8000);
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: 1.4, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="fixed bottom-5 right-5 z-50 sm:bottom-7 sm:right-7"
    >
      <div className="gradient-border rounded-full shadow-cardHover">
        <motion.a
          href={site.appButton.href}
          onClick={() => setExpanded(false)}
          animate={{ width: expanded ? 'auto' : 'auto' }}
          className="group relative flex items-center gap-2.5 overflow-hidden rounded-full bg-ink py-3.5 pl-4 pr-5 text-white"
          onMouseEnter={() => setExpanded(true)}
        >
          <span
            aria-hidden
            className="absolute inset-0 bg-gradient-to-r from-maroon via-maroon-dark to-green opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gold text-ink transition-transform duration-500 group-hover:rotate-12">
            {expanded ? <X className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
          </span>
          <motion.span
            initial={false}
            animate={{ width: expanded ? 'auto' : 0, opacity: expanded ? 1 : 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden whitespace-nowrap text-sm font-medium"
          >
            {site.appButton.label}
            <span className="ml-2 block text-[0.65rem] font-normal text-gold">iOS & Android</span>
          </motion.span>
          {!expanded && !reduce && (
            <span
              aria-hidden
              className="absolute inset-0 rounded-full ring-2 ring-gold/50"
              style={{ animation: 'pulseRing 2.4s ease-out infinite' }}
            />
          )}
        </motion.a>
      </div>
    </motion.div>
  );
}
