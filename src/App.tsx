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

function App() {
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
