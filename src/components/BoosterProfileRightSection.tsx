'use client';

import React, { useState, useEffect } from 'react';
import BoosterGameSelectorModal from '@/components/BoosterGameSelectorModal';
import BoosterReviewList from '@/components/BoosterReviewList';
import HireBoosterModal from '@/components/HireBoosterModal';

interface BoosterGameItem {
  gameCode: string;
  ranks?: string[];
  servers?: string[];
}

interface BoosterProfileRightSectionProps {
  boosterId: string;
  boosterUsername: string;
  boosterName: string;
  boosterAvatar?: string;
  boosterGames?: BoosterGameItem[];
  customServices?: any[];
  reviews?: any[];
}

export default function BoosterProfileRightSection({
  boosterId,
  boosterUsername,
  boosterName,
  boosterAvatar,
  boosterGames = [],
  customServices = [],
  reviews = [],
}: BoosterProfileRightSectionProps) {
  const defaultGameCode = boosterGames[0]?.gameCode || 'LOL';
  const [isHireModalOpen, setIsHireModalOpen] = useState(false);
  const [selectedGameForHire, setSelectedGameForHire] = useState(defaultGameCode);

  // Lắng nghe sự kiện click nút "Thuê ngay" từ Header Actions
  useEffect(() => {
    const handleOpenModal = (event: any) => {
      const gameId = event?.detail?.gameId;
      if (gameId) {
        setSelectedGameForHire(gameId);
      } else {
        setSelectedGameForHire(defaultGameCode);
      }
      setIsHireModalOpen(true);
    };

    window.addEventListener('open-hire-booster-modal', handleOpenModal);
    return () => {
      window.removeEventListener('open-hire-booster-modal', handleOpenModal);
    };
  }, [defaultGameCode]);

  const handleSelectGame = (gameId: string) => {
    setSelectedGameForHire(gameId);
    setIsHireModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* 1. Tựa Game & Dịch Vụ Cung Cấp */}
      <section className="bg-[#11131A] border border-zinc-800/90 rounded-2xl p-4 sm:p-5 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-10 w-56 h-56 bg-cyan-500/8 rounded-full blur-[70px] pointer-events-none" />

        <BoosterGameSelectorModal
          boosterUsername={boosterUsername}
          boosterName={boosterName}
          boosterAvatar={boosterAvatar}
          boosterGames={boosterGames}
          customServices={customServices}
          onSelectGameToHire={handleSelectGame}
        />
      </section>

      {/* 2. Đánh giá từ khách hàng */}
      <BoosterReviewList reviews={reviews || []} />

      {/* 3. Modal Thuê Booster */}
      <HireBoosterModal
        isOpen={isHireModalOpen}
        onClose={() => setIsHireModalOpen(false)}
        boosterUsername={boosterUsername}
        boosterName={boosterName}
        boosterAvatar={boosterAvatar}
        boosterId={boosterId}
        initialGameId={selectedGameForHire}
        boosterGames={boosterGames}
        customServices={customServices}
      />
    </div>
  );
}
