import { Suspense } from 'react';
import type { Metadata } from 'next';
import BinPageContent from './BinPageContent';
import Navbar from '@/components/layout/Navbar';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Bin ${id}`,
  };
}

export default function BinPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <>
          <Navbar />
          <main id="main-content" className="neo-container py-24 text-center">
            <p className="neo-heading text-xl">Loading bin...</p>
          </main>
        </>
      }
    >
      <BinPageContent params={params} />
    </Suspense>
  );
}
