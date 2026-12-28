import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, X, ArrowUpRight } from 'lucide-react';
import site from '@/content/site.json';
import { Magnetic } from '@/components/motion/Primitives';
import { useAccountLabel } from '@/hooks/useAccount';

type NavItem = {
  label: string;
  href: string;
  mega?: { title: string; description: string; href: string }[];
};

export default function Header({ solid = false }) {
  const accountLabel = useAccountLabel();
  const [scrolled, setScrolled] = useState(solid);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMega, setOpenMega] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(solid || window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [solid]);

  const navItems = site.nav as NavItem[];

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* Floating transparent state over hero */}
      <motion.div
        animate={{
          backgroundColor: scrolled ? 'rgba(255,255,255,0.82)' : 'rgba(255,255,255,0)',
          backdropFilter: scrolled ? 'blur(18px)' : 'blur(0px)',
          boxShadow: scrolled ? '0 12px 40px -18px rgba(35,35,35,0.25)' : '0 0 0 rgba(0,0,0,0)',
        }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="border-b"
        style={{ borderColor: scrolled ? 'rgba(35,35,35,0.06)' : 'transparent' }}
      >
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-all duration-500 sm:px-6 ${
            scrolled ? 'py-2.5' : 'py-4'
          }`}
        >
          <Link to="/" className="flex items-center" aria-label="Devas Unlimited home">
            <img
              src={site.logo}
              alt="Devas Unlimited"
              className={`w-auto transition-all duration-500 ${
                scrolled
                  ? 'h-11 rounded-xl bg-white/70 p-1 shadow-sm'
                  : 'h-14 rounded-full bg-white/90 p-1.5 shadow-card'
              }`}
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-0.5 xl:flex">
            {navItems.map((item) => (
              <div key={item.label} className="group relative">
                <Link
                  to={item.href}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-[0.83rem] font-medium tracking-wide transition-colors duration-300 xl:px-4 ${
                    scrolled
                      ? 'text-ink hover:bg-maroon-50 hover:text-maroon'
                      : 'text-white/90 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.mega && (
                    <ChevronDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-180" />
                  )}
                </Link>
                {item.mega && (
                  <AnimatePresence>
                    <motion.div
                      initial={false}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="invisible absolute left-1/2 top-full z-50 w-[30rem] -translate-x-1/2 pt-3 opacity-0 transition-all duration-300 group-hover:visible group-hover:opacity-100"
                    >
                      <motion.div className="overflow-hidden rounded-3xl border border-white/40 bg-white/85 p-3 shadow-cardHover backdrop-blur-2xl">
                        <div className="grid gap-1">
                          {item.mega.map((entry) => (
                            <a
                              key={entry.title}
                              href={entry.href}
                              className="group/entry flex items-start justify-between gap-4 rounded-2xl p-4 transition-colors duration-300 hover:bg-cream"
                            >
                              <span>
                                <span className="block font-serif text-lg font-semibold text-green">
                                  {entry.title}
                                </span>
                                <span className="mt-0.5 block text-xs leading-relaxed text-ink/60">
                                  {entry.description}
                                </span>
                              </span>
                              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-gold-dark opacity-0 transition-all duration-300 group-hover/entry:opacity-100" />
                            </a>
                          ))}
                        </div>
                      </motion.div>
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>
            ))}
            <Magnetic>
              <Link
                to="/account"
                className="ml-3 inline-flex items-center whitespace-nowrap rounded-full bg-maroon px-5 py-2.5 text-[0.83rem] font-semibold text-white shadow-card transition-colors duration-300 hover:bg-maroon-dark"
              >
                {accountLabel}
              </Link>
            </Magnetic>
          </nav>

          {/* Mobile toggle */}
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((v) => !v)}
            className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition-colors duration-300 xl:hidden ${
              scrolled ? 'bg-maroon-50 text-maroon' : 'bg-white/15 text-white'
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </motion.div>

      {/* Mobile menu overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 top-0 -z-10 overflow-y-auto bg-white/95 backdrop-blur-2xl xl:hidden"
          >
            <div className="flex min-h-full flex-col justify-center gap-1 px-8 pb-12 pt-24">
              {navItems.map((item, i) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 + i * 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  {item.mega ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setOpenMega(openMega === item.label ? null : item.label)}
                        className="flex w-full items-center justify-between py-3 text-left font-serif text-3xl font-semibold text-ink"
                      >
                        {item.label}
                        <ChevronDown
                          className={`h-6 w-6 text-gold-dark transition-transform ${openMega === item.label ? 'rotate-180' : ''}`}
                        />
                      </button>
                      <AnimatePresence>
                        {openMega === item.label && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="ml-3 space-y-1 border-l-2 border-gold pl-4">
                              {item.mega.map((entry) => (
                                <a
                                  key={entry.title}
                                  href={entry.href}
                                  onClick={() => setMobileOpen(false)}
                                  className="block py-2"
                                >
                                  <span className="block text-sm font-semibold text-green">{entry.title}</span>
                                  <span className="block text-xs text-ink/60">{entry.description}</span>
                                </a>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  ) : (
                    <Link
                      to={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="block py-3 font-serif text-3xl font-semibold text-ink"
                    >
                      {item.label}
                    </Link>
                  )}
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Link to="/account" onClick={() => setMobileOpen(false)} className="mt-6 block rounded-full bg-maroon py-4 text-center text-sm font-semibold text-white">{accountLabel}</Link>
              </motion.div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
