'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import EsportsFooter from '@/components/home/EsportsFooter';
import TftTeamBuilder from '@/components/home/TftTeamBuilder';

function TftBuilderInner() {
  const searchParams = useSearchParams();
  const compSlug = searchParams.get('comp') || undefined;
  return <TftTeamBuilder initialCompSlug={compSlug} />;
}

export default function TftBuilderPage() {
  return (
    <div className="min-h-screen bg-[#050608] text-zinc-100 font-sans">
      <Navbar />
      <main className="pt-20 pb-14">
        <Suspense fallback={null}>
          <TftBuilderInner />
        </Suspense>
      </main>
      <EsportsFooter />
    </div>
  );
}
