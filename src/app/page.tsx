'use client';

import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import UploadZone from '@/components/UploadZone';
import HeroSection from '@/components/HeroSection';
import FeaturesSection from '@/components/FeaturesSection';

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <HeroSection />

        <section className="neo-container pt-2 pb-12 md:pb-16" aria-label="Upload files">
          <UploadZone />
        </section>

        <FeaturesSection />
      </main>
      <Footer />
    </>
  );
}
