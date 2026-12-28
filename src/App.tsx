import Header from '@/components/Header';
import HeroCarousel from '@/components/HeroCarousel';
import SacredPairing from '@/components/SacredPairing';
import Offerings from '@/components/Offerings';
import WhyUs from '@/components/WhyUs';
import Testimonials from '@/components/Testimonials';
import FinalCta from '@/components/FinalCta';
import Footer from '@/components/Footer';
import FloatingAppButton from '@/components/FloatingAppButton';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { lazy, Suspense } from 'react';

const Admin = lazy(() => import('@/pages/AdminPage'));
const Catalog = lazy(() => import('@/pages/WhatWeOfferPage'));

function App() {
  const path = window.location.pathname.replace(/\/+$/, '');
  const admin = path === '/admin';
  if (!admin && !/^\/what-we-offer(\/|$)/.test(path)) return <Home />;
  return (
    <>
      <Header solid />
      <Suspense fallback={<p className="pt-32 text-center">Loading...</p>}>
        {admin ? (
          import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY ? (
            <Admin />
          ) : (
            <main className="mx-auto min-h-screen max-w-lg px-6 pt-44">
              <h1 className="font-serif text-5xl">Offer Dashboard</h1>
              <p className="mt-6">Connect Supabase to manage the catalog. The preview is read-only.</p>
              <a className="mt-6 block text-maroon underline" href="/what-we-offer">
                View What We Offer
              </a>
            </main>
          )
        ) : (
          <Catalog />
        )}
      </Suspense>
      <Footer />
    </>
  );
}

function Home() {
  useSmoothScroll();
  useScrollReveal();

  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <HeroCarousel />
        <SacredPairing />
        <Offerings />
        <WhyUs />
        <Testimonials />
        <FinalCta />
      </main>
      <Footer />
      <FloatingAppButton />
    </div>
  );
}

export default App;
