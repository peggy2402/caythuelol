'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';
import Navbar from '@/components/Navbar';
import EsportsFooter from '@/components/home/EsportsFooter';
import TftAcademyCompDetail, { AcademyGuideDto } from '@/components/home/TftAcademyCompDetail';

export default function TftCompDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || '').trim();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [patch, setPatch] = useState('19.2b');
  const [guide, setGuide] = useState<AcademyGuideDto | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError('');

    fetch(`/api/tft/academy?set=19&slug=${encodeURIComponent(slug)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (!data?.success || !Array.isArray(data.guides) || data.guides.length === 0) {
          setError('Không tìm thấy hướng dẫn đội hình này');
          return;
        }
        setPatch(data.patch || '19.2b');
        setGuide(data.guides[0]);
      })
      .catch(() => {
        if (active) setError('Không thể tải chi tiết đội hình lúc này');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-[#050608] text-zinc-100 font-sans">
      <Navbar />
      <main className="pt-20 pb-14">
        {loading && (
          <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
            <p className="text-sm text-zinc-400">Đang tải hướng dẫn chi tiết &amp; dịch sang Tiếng Việt...</p>
          </div>
        )}

        {!loading && error && (
          <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
            <p className="text-sm text-rose-300 font-semibold">{error}</p>
            <Link
              href="/tft/comps"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-200 text-xs font-bold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại Bảng Xếp Hạng</span>
            </Link>
          </div>
        )}

        {!loading && !error && guide && (
          <TftAcademyCompDetail guide={guide} patch={patch} />
        )}
      </main>
      <EsportsFooter />
    </div>
  );
}
