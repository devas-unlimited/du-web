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
import { AccountContext, useAccountSession } from '@/hooks/useAccount';
import { lazy, Suspense, useEffect } from 'react';
import { ScrollRestoration, useLocation } from 'react-router-dom';

const Admin = lazy(() => import('@/pages/AdminPage'));
const Catalog = lazy(() => import('@/pages/WhatWeOfferPage'));
const Blog = lazy(() => import('@/pages/BlogPage'));
const Shop = lazy(() => import('@/pages/ShopPage'));
const Account = lazy(() => import('@/pages/AccountPage'));

function App() {
  const user = useAccountSession();
  return (
    <AccountContext.Provider value={user}>
      <ScrollRestoration />
      <Pages />
    </AccountContext.Provider>
  );
}

function Pages() {
  const { pathname: path } = useLocation();
  const admin = /^\/admin(\/|$)/.test(path);
  const blog = /^\/blog(\/|$)/.test(path);
  const shop = /^\/shop(\/|$)/.test(path);
  const account = /^\/account\/?$/.test(path);
  if (!admin && !account && !blog && !shop && !/^\/what-we-offer(\/|$)/.test(path)) return <Home />;
  return (
    <>
      {!admin && <Header solid />}
      <Suspense
        fallback={
          <div className="grid min-h-screen place-items-center" role="status">
            Loading...
          </div>
        }
      >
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
        ) : account ? (
          <Account />
        ) : blog ? (
          <Blog key={path} />
        ) : shop ? (
          <Shop key={path} />
        ) : (
          <Catalog />
        )}
      </Suspense>
      {!admin && <Footer />}
    </>
  );
}

function Home() {
  useEffect(() => {
    document.title = 'Devas Unlimited — Spiritual Retreats & Self Discovery';
  }, []);
  useSmoothScroll();
  useScrollReveal();

  return (
    <div className="min-h-screen">
      <Header />
      <main className="screen-enter">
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
