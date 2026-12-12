'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Upload, X, Loader2, ShieldAlert, ZoomIn, Calculator, Zap, Star } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '@/lib/api';
import ImageLightbox from '@/components/ui/ImageLightbox';
import { calculateAovStarDifferencePricing, isAovRankExceeded } from '@/lib/aov';
import { VALORANT_RANK_STEPS, LOL_RANK_STEPS } from '@/lib/rank-calculator';

interface ReportRankMismatchModalProps {
  orderId: string;
  declaredRank?: string;
  targetRank?: string;
  serviceType?: string;
  game?: string;
  orderTotal?: number;
  depositAmount?: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface TierConfig {
  divisions?: string[];
  maxStars?: number;
  minStars?: number;
  type: 'division' | 'star' | 'division_star' | 'points';
  unit: string;
  defaultStars: number;
  quickStars?: number[];
  note?: string;
}

const AOV_TIER_CONFIGS: Record<string, TierConfig> = {
  'Đồng': {
    divisions: ['III', 'II', 'I'],
    maxStars: 3,
    type: 'division',
    unit: 'sao',
    defaultStars: 1,
  },
  'Bạc': {
    divisions: ['III', 'II', 'I'],
    maxStars: 3,
    type: 'division',
    unit: 'sao',
    defaultStars: 1,
  },
  'Vàng': {
    divisions: ['IV', 'III', 'II', 'I'],
    maxStars: 4,
    type: 'division',
    unit: 'sao',
    defaultStars: 1,
  },
  'Bạch Kim': {
    divisions: ['V', 'IV', 'III', 'II', 'I'],
    maxStars: 5,
    type: 'division',
    unit: 'sao',
    defaultStars: 1,
  },
  'Kim Cương': {
    divisions: ['V', 'IV', 'III', 'II', 'I'],
    maxStars: 5,
    type: 'division',
    unit: 'sao',
    defaultStars: 1,
  },
  'Tinh Anh': {
    divisions: ['V', 'IV', 'III', 'II', 'I'],
    maxStars: 5,
    type: 'division',
    unit: 'sao',
    defaultStars: 4,
  },
  'Cao Thủ': {
    type: 'star',
    minStars: 0,
    maxStars: 19,
    unit: 'sao',
    defaultStars: 0,
    quickStars: [0, 5, 10, 15, 19],
    note: 'Mốc 0 – 19 sao (Cao Thủ ➔ ĐCT IV)',
  },
  'Đại Cao Thủ': {
    divisions: ['IV', 'III', 'II', 'I'],
    type: 'division_star',
    minStars: 10,
    maxStars: 49,
    unit: 'sao',
    defaultStars: 25,
    quickStars: [20, 25, 30, 35, 40, 45, 49],
    note: 'Mốc 20 – 49 sao (ĐCT III – I cày theo sao, không tính 5★/đoàn)',
  },
  'Chiến Tướng': {
    type: 'star',
    minStars: 50,
    maxStars: 74,
    unit: 'sao',
    defaultStars: 50,
    quickStars: [50, 55, 60, 65, 70, 74],
    note: 'Mốc 50 – 74 sao',
  },
  'Chiến Thần': {
    type: 'star',
    minStars: 75,
    maxStars: 999,
    unit: 'sao',
    defaultStars: 75,
    quickStars: [75, 80, 85, 90, 95, 99],
    note: 'Mốc 75 – 99 sao (hoặc 100★+)',
  },
};

const VALORANT_TIER_CONFIGS: Record<string, TierConfig> = {
  Iron: { divisions: ['1', '2', '3'], type: 'points', minStars: 0, maxStars: 99, unit: 'RR', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  Bronze: { divisions: ['1', '2', '3'], type: 'points', minStars: 0, maxStars: 99, unit: 'RR', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  Silver: { divisions: ['1', '2', '3'], type: 'points', minStars: 0, maxStars: 99, unit: 'RR', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  Gold: { divisions: ['1', '2', '3'], type: 'points', minStars: 0, maxStars: 99, unit: 'RR', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  Platinum: { divisions: ['1', '2', '3'], type: 'points', minStars: 0, maxStars: 99, unit: 'RR', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  Diamond: { divisions: ['1', '2', '3'], type: 'points', minStars: 0, maxStars: 99, unit: 'RR', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  Ascendant: { divisions: ['1', '2', '3'], type: 'points', minStars: 0, maxStars: 99, unit: 'RR', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  Immortal: {
    divisions: ['1', '2', '3'],
    type: 'points',
    minStars: 0,
    maxStars: 999,
    unit: 'RR',
    defaultStars: 0,
    quickStars: [0, 50, 100, 200],
    note: 'Immortal tính điểm RR tích lũy',
  },
  Radiant: {
    type: 'points',
    minStars: 0,
    maxStars: 2000,
    unit: 'RR',
    defaultStars: 0,
    quickStars: [0, 200, 400, 600],
    note: 'Bậc cao nhất VALORANT',
  },
};

const LOL_TIER_CONFIGS: Record<string, TierConfig> = {
  'Sắt': { divisions: ['IV', 'III', 'II', 'I'], type: 'points', minStars: 0, maxStars: 99, unit: 'LP', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  'Đồng': { divisions: ['IV', 'III', 'II', 'I'], type: 'points', minStars: 0, maxStars: 99, unit: 'LP', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  'Bạc': { divisions: ['IV', 'III', 'II', 'I'], type: 'points', minStars: 0, maxStars: 99, unit: 'LP', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  'Vàng': { divisions: ['IV', 'III', 'II', 'I'], type: 'points', minStars: 0, maxStars: 99, unit: 'LP', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  'Bạch Kim': { divisions: ['IV', 'III', 'II', 'I'], type: 'points', minStars: 0, maxStars: 99, unit: 'LP', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  'Lục Bảo': { divisions: ['IV', 'III', 'II', 'I'], type: 'points', minStars: 0, maxStars: 99, unit: 'LP', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  'Kim Cương': { divisions: ['IV', 'III', 'II', 'I'], type: 'points', minStars: 0, maxStars: 99, unit: 'LP', defaultStars: 0, quickStars: [0, 25, 50, 75] },
  'Cao Thủ': { type: 'points', minStars: 0, maxStars: 2000, unit: 'LP', defaultStars: 0, quickStars: [0, 100, 200, 300] },
  'Đại Cao Thủ': { type: 'points', minStars: 0, maxStars: 2000, unit: 'LP', defaultStars: 300, quickStars: [300, 400, 500, 600] },
  'Thách Đấu': { type: 'points', minStars: 0, maxStars: 2500, unit: 'LP', defaultStars: 600, quickStars: [600, 800, 1000, 1200] },
};

function matchValorantStepIndex(rankStr?: string): number {
  if (!rankStr) return -1;
  const norm = rankStr.trim().toLowerCase();
  if (norm.includes('radiant') || norm.includes('tỏa sáng')) {
    return VALORANT_RANK_STEPS.findIndex((s) => s.id === 'RADIANT');
  }
  const tierMap: Array<[string[], string]> = [
    [['iron', 'sắt', 'sat'], 'IRON'],
    [['bronze', 'đồng', 'dong'], 'BRONZE'],
    [['silver', 'bạc', 'bac'], 'SILVER'],
    [['gold', 'vàng', 'vang'], 'GOLD'],
    [['platinum', 'plat', 'bạch kim', 'bach kim'], 'PLATINUM'],
    [['diamond', 'kim cương', 'kim cuong'], 'DIAMOND'],
    [['ascendant', 'huyền thoại', 'huyen thoai'], 'ASCENDANT'],
    [['immortal', 'bất tử', 'bat tu'], 'IMMORTAL'],
  ];
  let matchedTier = '';
  for (const [keywords, tier] of tierMap) {
    if (keywords.some((k) => norm.includes(k))) {
      matchedTier = tier;
      break;
    }
  }
  if (!matchedTier) return -1;
  const divMatch = norm.match(/\b(3|2|1|iii|ii|i)\b/);
  const romanToNum: Record<string, string> = { i: '1', ii: '2', iii: '3', '1': '1', '2': '2', '3': '3' };
  const div = divMatch ? romanToNum[divMatch[1]] || '1' : '1';
  return VALORANT_RANK_STEPS.findIndex((s) => s.id === `${matchedTier}_${div}`);
}

function matchLolStepIndex(rankStr?: string): number {
  if (!rankStr) return -1;
  const norm = rankStr.trim().toLowerCase();
  if (norm.includes('cao thủ') || norm.includes('cao thu') || norm.includes('master')) {
    return LOL_RANK_STEPS.findIndex((s) => s.id === 'MASTER');
  }
  const tierMap: Array<[string[], string]> = [
    [['sắt', 'sat', 'iron'], 'IRON'],
    [['đồng', 'dong', 'bronze'], 'BRONZE'],
    [['bạc', 'bac', 'silver'], 'SILVER'],
    [['vàng', 'vang', 'gold'], 'GOLD'],
    [['bạch kim', 'bach kim', 'platinum'], 'PLATINUM'],
    [['lục bảo', 'luc bao', 'emerald'], 'EMERALD'],
    [['kim cương', 'kim cuong', 'diamond'], 'DIAMOND'],
  ];
  let matchedTier = '';
  for (const [keywords, tier] of tierMap) {
    if (keywords.some((k) => norm.includes(k))) {
      matchedTier = tier;
      break;
    }
  }
  if (!matchedTier) return -1;
  const divMatch = norm.match(/\b(iv|iii|ii|i|4|3|2|1)\b/);
  const romanToNum: Record<string, string> = { iv: '4', iii: '3', ii: '2', i: '1', '4': '4', '3': '3', '2': '2', '1': '1' };
  const div = divMatch ? romanToNum[divMatch[1]] || '4' : '4';
  return LOL_RANK_STEPS.findIndex((s) => s.id === `${matchedTier}_${div}`);
}

export default function ReportRankMismatchModal({
  orderId,
  declaredRank,
  targetRank,
  serviceType,
  game,
  orderTotal = 0,
  depositAmount = 0,
  isOpen,
  onClose,
  onSuccess,
}: ReportRankMismatchModalProps) {
  const isAov =
    (game || '').toUpperCase().includes('AOV') ||
    (game || '').toUpperCase().includes('LIENQUAN') ||
    (game || '').toUpperCase().includes('LIÊN QUÂN') ||
    (serviceType || '').toLowerCase().includes('lienquan');

  const isValorant =
    (game || '').toUpperCase().includes('VALORANT') ||
    (game || '').toUpperCase() === 'VAL';

  const activeTierConfigs = isValorant
    ? VALORANT_TIER_CONFIGS
    : isAov
    ? AOV_TIER_CONFIGS
    : LOL_TIER_CONFIGS;

  const activeRankTiers = Object.keys(activeTierConfigs);

  const defaultTierKey = isValorant ? 'Gold' : isAov ? 'Tinh Anh' : 'Vàng';
  const defaultDivKey = isValorant ? '1' : isAov ? 'III' : 'IV';
  const defaultStarsVal = isAov ? 4 : 0;

  const [mounted, setMounted] = useState(false);
  const [selectedTier, setSelectedTier] = useState<string>(defaultTierKey);
  const [selectedDivision, setSelectedDivision] = useState<string>(defaultDivKey);
  const [selectedStars, setSelectedStars] = useState<number>(defaultStarsVal);
  const [isManualInput, setIsManualInput] = useState<boolean>(false);
  const [verifiedRank, setVerifiedRank] = useState(
    isValorant ? 'Gold 1' : isAov ? 'Tinh Anh III (4 sao)' : 'Vàng IV'
  );
  const [proofImage, setProofImage] = useState('');
  const [note, setNote] = useState('');
  const [proposedPrice, setProposedPrice] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [autoCalcInfo, setAutoCalcInfo] = useState<{
    totalUnits: number;
    unitLabel: string;
    totalPrice: number;
  } | null>(null);

  const isNetWins =
    (serviceType || '').toUpperCase().includes('NET_WINS') ||
    (serviceType || '').toLowerCase().includes('net-wins') ||
    (serviceType || '').toLowerCase().includes('thắng') ||
    (serviceType || '').toLowerCase().includes('sao');

  // Cập nhật chuỗi verifiedRank khi thay đổi lựa chọn
  const buildRankString = (tier: string, div: string, stars: number) => {
    const config = activeTierConfigs[tier] || activeTierConfigs[defaultTierKey];
    if (!config) return tier;
    if (config.type === 'points') {
      const base = config.divisions && config.divisions.length > 0 ? `${tier} ${div}` : tier;
      return stars > 0 ? `${base} (${stars} ${config.unit})` : base;
    }
    if (config.type === 'star') {
      return `${tier} (${stars} ${config.unit})`;
    }
    if (config.type === 'division_star') {
      return `${tier} ${div} (${stars} ${config.unit})`;
    }
    return `${tier} ${div} (${stars} sao)`;
  };

  // Khởi tạo bậc rank mặc định khớp với game & declaredRank khi mở modal
  useEffect(() => {
    if (!isOpen) return;
    if (isValorant) {
      const idx = matchValorantStepIndex(declaredRank);
      const step = idx >= 0 ? VALORANT_RANK_STEPS[idx] : VALORANT_RANK_STEPS.find((s) => s.id === 'GOLD_1');
      if (step) {
        const tierLabel = step.label.split(' ')[0] || 'Gold';
        const divLabel = step.division || '1';
        setSelectedTier(tierLabel);
        setSelectedDivision(divLabel);
        setSelectedStars(0);
        setVerifiedRank(step.label);
      }
    } else if (!isAov) {
      const idx = matchLolStepIndex(declaredRank);
      const step = idx >= 0 ? LOL_RANK_STEPS[idx] : LOL_RANK_STEPS.find((s) => s.id === 'GOLD_4');
      if (step) {
        const parts = step.label.split(' ');
        const hasDiv = Boolean(step.division);
        const tierLabel = hasDiv ? parts.slice(0, -1).join(' ') : step.label;
        const divLabel = step.division || 'IV';
        setSelectedTier(tierLabel);
        setSelectedDivision(divLabel);
        setSelectedStars(0);
        setVerifiedRank(step.label);
      }
    } else {
      setSelectedTier('Tinh Anh');
      setSelectedDivision('III');
      setSelectedStars(4);
      setVerifiedRank('Tinh Anh III (4 sao)');
    }
  }, [isOpen, isValorant, isAov, declaredRank]);

  const isTargetExceeded = (() => {
    if (!targetRank || !verifiedRank) return false;
    if (isAov) {
      return isAovRankExceeded(verifiedRank, targetRank);
    }
    if (isValorant) {
      const fromIdx = matchValorantStepIndex(verifiedRank);
      const toIdx = matchValorantStepIndex(targetRank);
      return fromIdx !== -1 && toIdx !== -1 && fromIdx >= toIdx;
    }
    const fromIdx = matchLolStepIndex(verifiedRank);
    const toIdx = matchLolStepIndex(targetRank);
    return fromIdx !== -1 && toIdx !== -1 && fromIdx >= toIdx;
  })();

  // Tự động tính giá chênh lệch theo từng game (AOV sao, VALORANT bậc, LMHT bậc)
  useEffect(() => {
    if (!targetRank || !verifiedRank) {
      setAutoCalcInfo(null);
      return;
    }
    if (isTargetExceeded) {
      setAutoCalcInfo(null);
      setProposedPrice('');
      return;
    }

    if (isAov && isNetWins) {
      const calc = calculateAovStarDifferencePricing(verifiedRank, targetRank);
      if (calc.totalPrice > 0) {
        setAutoCalcInfo({
          totalUnits: calc.totalStars,
          unitLabel: 'sao',
          totalPrice: calc.totalPrice,
        });
        setProposedPrice(calc.totalPrice.toString());
      } else {
        setAutoCalcInfo(null);
      }
      return;
    }

    if (isValorant) {
      const fromIdx = matchValorantStepIndex(verifiedRank);
      const toIdx = matchValorantStepIndex(targetRank);
      if (fromIdx !== -1 && toIdx !== -1 && toIdx > fromIdx) {
        let total = 0;
        for (let i = fromIdx; i < toIdx; i++) {
          total += VALORANT_RANK_STEPS[i].stepPrice;
        }
        setAutoCalcInfo({
          totalUnits: toIdx - fromIdx,
          unitLabel: 'bậc',
          totalPrice: total,
        });
        setProposedPrice(total.toString());
      } else {
        setAutoCalcInfo(null);
      }
      return;
    }

    if (!isAov) {
      const fromIdx = matchLolStepIndex(verifiedRank);
      const toIdx = matchLolStepIndex(targetRank);
      if (fromIdx !== -1 && toIdx !== -1 && toIdx > fromIdx) {
        let total = 0;
        for (let i = fromIdx; i < toIdx; i++) {
          total += LOL_RANK_STEPS[i].stepPrice;
        }
        setAutoCalcInfo({
          totalUnits: toIdx - fromIdx,
          unitLabel: 'bậc',
          totalPrice: total,
        });
        setProposedPrice(total.toString());
      } else {
        setAutoCalcInfo(null);
      }
    }
  }, [isAov, isValorant, isNetWins, targetRank, verifiedRank, isTargetExceeded]);

  const handleSelectTier = (tier: string) => {
    setSelectedTier(tier);
    const config = activeTierConfigs[tier];
    let newDiv = selectedDivision;
    let newStars = selectedStars;

    if (config?.divisions) {
      if (!config.divisions.includes(newDiv)) {
        newDiv = config.divisions[0];
      }
    }

    if (config?.type === 'division') {
      if (config.maxStars && newStars > config.maxStars) {
        newStars = config.maxStars;
      }
      if (newStars < 1) newStars = 1;
    } else if (config?.type === 'points') {
      newStars = config.defaultStars ?? 0;
    } else {
      newStars = config?.defaultStars ?? 0;
      if (tier === 'Đại Cao Thủ' && isAov) {
        newDiv = 'III';
      }
    }

    setSelectedDivision(newDiv);
    setSelectedStars(newStars);
    setVerifiedRank(buildRankString(tier, newDiv, newStars));
  };

  const handleSelectDivision = (div: string) => {
    setSelectedDivision(div);
    let stars = selectedStars;
    if (isAov && selectedTier === 'Đại Cao Thủ') {
      if (div === 'IV' && (stars < 10 || stars > 20)) stars = 19;
      else if (div === 'III' && (stars < 20 || stars > 29)) stars = 25;
      else if (div === 'II' && (stars < 30 || stars > 39)) stars = 35;
      else if (div === 'I' && (stars < 40 || stars > 49)) stars = 45;
      setSelectedStars(stars);
    }
    setVerifiedRank(buildRankString(selectedTier, div, stars));
  };

  const handleSelectStars = (stars: number) => {
    setSelectedStars(stars);
    let div = selectedDivision;
    if (isAov && selectedTier === 'Đại Cao Thủ') {
      if (stars >= 40) div = 'I';
      else if (stars >= 30) div = 'II';
      else if (stars >= 20) div = 'III';
      else div = 'IV';
      setSelectedDivision(div);
    }
    setVerifiedRank(buildRankString(selectedTier, div, stars));
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  // Tự động chặn và đóng modal nếu là game đã có API xác thực (LOL, Valorant, TFT...)
  useEffect(() => {
    if (isOpen && !isAov) {
      toast.error('Tựa game này đã có API xác thực Riot Games tự động, không áp dụng báo cáo sai lệch rank!');
      onClose();
    }
  }, [isOpen, isAov, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !previewOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, previewOpen, onClose]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'order-proofs');
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/upload`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setProofImage(data.url);
        toast.success('Tải ảnh bằng chứng thành công');
      } else {
        toast.error(data.message || 'Tải ảnh thất bại');
      }
    } catch {
      toast.error('Lỗi khi tải ảnh lên server');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedRank.trim()) {
      toast.error('Vui lòng nhập Rank thực tế phát hiện trong game');
      return;
    }
    if (!proofImage.trim()) {
      toast.error('Vui lòng tải ảnh chụp màn hình game làm bằng chứng');
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/orders/${orderId}/verify-rank`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          verifiedRank: verifiedRank.trim(),
          proofImage: proofImage.trim(),
          note: note.trim(),
          proposedPrice: proposedPrice ? Number(proposedPrice) : undefined,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Đã gửi báo cáo sai lệch Rank và báo giá mới cho khách hàng!');
        onSuccess();
        onClose();
      } else {
        toast.error(data.message || 'Gửi báo cáo thất bại');
      }
    } catch {
      toast.error('Lỗi kết nối khi gửi báo cáo');
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted) return null;

  return (
    <>
      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="report-rank-mismatch-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onClose}
              className="fixed inset-0 z-[9990] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 14 }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-lg max-h-[min(680px,calc(100dvh-2rem))] flex flex-col overflow-hidden rounded-2xl bg-zinc-900 border border-amber-500/30 shadow-2xl"
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-3 p-4 sm:p-6 pb-3 sm:pb-4 border-b border-zinc-800 shrink-0">
                  <div className="flex items-center gap-2.5 text-amber-400 min-w-0">
                    <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 shrink-0">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-white text-base truncate">
                        Báo cáo sai lệch rank
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Đơn hàng sẽ tạm dừng để khách xác nhận bù phí
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Đóng hộp thoại"
                    className="w-8 h-8 rounded-full bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-zinc-700/70 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-zinc-600">
                  {/* Thông tin Rank khai báo */}
                  <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800 text-xs flex items-center justify-between gap-2">
                    <span className="text-zinc-400">Rank khách khai báo ban đầu:</span>
                    <span className="font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-500/20 whitespace-nowrap">
                      {declaredRank || 'Chưa xác định'}
                    </span>
                  </div>

                  {/* Chọn hoặc nhập Rank thực tế */}
                  <div className="space-y-2.5 rounded-xl bg-zinc-950/60 border border-zinc-800 p-3.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-zinc-300 uppercase tracking-wide">
                        Rank thực tế trong tài khoản game <span className="text-rose-400">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsManualInput(!isManualInput)}
                        className="text-[11px] text-amber-400 hover:text-amber-300 underline font-semibold transition-colors"
                      >
                        {isManualInput ? 'Chọn theo nấc chuẩn' : 'Nhập tay tự do'}
                      </button>
                    </div>

                    {isManualInput ? (
                      <input
                        type="text"
                        required
                        value={verifiedRank}
                        onChange={(e) => setVerifiedRank(e.target.value)}
                        placeholder={
                          isValorant
                            ? 'Ví dụ: Gold 2 (35 RR), Platinum 1, Ascendant 2...'
                            : isAov
                            ? 'Ví dụ: Tinh Anh III (4 sao), Cao Thủ (1 sao)...'
                            : 'Ví dụ: Bạc II (20 LP), Vàng IV, Kim Cương I...'
                        }
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none transition-colors"
                      />
                    ) : (
                      (() => {
                        const currentConfig =
                          activeTierConfigs[selectedTier] || activeTierConfigs[defaultTierKey];
                        const starList =
                          currentConfig.type === 'division' && currentConfig.maxStars
                            ? Array.from({ length: currentConfig.maxStars }, (_, i) => i + 1)
                            : [];

                        return (
                          <div className="space-y-3">
                            {/* 1. Bậc xếp hạng */}
                            <div>
                              <span className="text-[11px] text-zinc-400 block mb-1.5 font-medium">1. Bậc xếp hạng:</span>
                              <div className="flex flex-wrap gap-1.5">
                                {activeRankTiers.map((tier) => (
                                  <button
                                    type="button"
                                    key={tier}
                                    onClick={() => handleSelectTier(tier)}
                                    className={`text-[11px] px-2.5 py-1.5 rounded-lg border font-semibold transition-all cursor-pointer ${
                                      selectedTier === tier
                                        ? 'bg-amber-500 text-black border-amber-400 font-bold shadow-md shadow-amber-500/20'
                                        : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700'
                                    }`}
                                  >
                                    {tier}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* 2. Nhánh phân bậc (Chỉ hiện với các bậc có phân nhánh) */}
                            {currentConfig.divisions && currentConfig.divisions.length > 0 && (
                              <div>
                                <span className="text-[11px] text-zinc-400 block mb-1.5 font-medium">2. Nhánh phân bậc:</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {currentConfig.divisions.map((div) => (
                                    <button
                                      type="button"
                                      key={div}
                                      onClick={() => handleSelectDivision(div)}
                                      className={`text-[11px] px-3 py-1.5 rounded-lg border font-bold transition-all cursor-pointer ${
                                        selectedDivision === div
                                          ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold ring-1 ring-amber-500/40 shadow-sm'
                                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                                      }`}
                                    >
                                      {selectedTier} {div}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* 3. Số sao / Điểm RR / Điểm LP thực tế */}
                            <div>
                              <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
                                <span className="text-[11px] text-zinc-400 font-medium">
                                  3.{' '}
                                  {currentConfig.type === 'points'
                                    ? `Điểm ${currentConfig.unit} hiện tại (tùy chọn):`
                                    : currentConfig.type === 'division'
                                    ? `Số sao thực tế (1 – ${currentConfig.maxStars} sao):`
                                    : 'Số sao tích lũy thực tế (cày theo sao):'}
                                </span>
                                {currentConfig.note && (
                                  <span className="text-[10px] text-amber-400/90 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full font-medium">
                                    {currentConfig.note}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {currentConfig.type === 'division' && starList.map((s) => (
                                  <button
                                    type="button"
                                    key={s}
                                    onClick={() => handleSelectStars(s)}
                                    className={`text-[11px] px-3 py-1.5 rounded-lg border font-bold transition-all cursor-pointer inline-flex items-center gap-1 ${
                                      selectedStars === s
                                        ? 'bg-amber-500/20 border-amber-500 text-amber-300 ring-1 ring-amber-500/40 shadow-sm'
                                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                                    }`}
                                  >
                                    <span>{s}</span>
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                                  </button>
                                ))}

                                {(currentConfig.type === 'star' ||
                                  currentConfig.type === 'division_star' ||
                                  currentConfig.type === 'points') && (
                                  <>
                                    {currentConfig.quickStars?.map((s) => (
                                      <button
                                        type="button"
                                        key={s}
                                        onClick={() => handleSelectStars(s)}
                                        className={`text-[11px] px-2.5 py-1.5 rounded-lg border font-bold transition-all cursor-pointer ${
                                          selectedStars === s
                                            ? 'bg-amber-500/20 border-amber-500 text-amber-300 ring-1 ring-amber-500/40 shadow-sm'
                                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                                        }`}
                                      >
                                        {s} {currentConfig.unit}
                                      </button>
                                    ))}
                                    <div className="flex items-center gap-1.5 ml-1">
                                      <span className="text-[10px] text-zinc-500">hoặc nhập:</span>
                                      <input
                                        type="number"
                                        min={currentConfig.minStars ?? 0}
                                        max={currentConfig.maxStars ?? 999}
                                        value={selectedStars}
                                        onChange={(e) => handleSelectStars(Math.max(0, Number(e.target.value) || 0))}
                                        className="w-20 bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1 text-base sm:text-xs text-white text-center font-bold focus:border-amber-500 outline-none"
                                        placeholder={`Số ${currentConfig.unit}`}
                                      />
                                      <span className="text-xs text-zinc-400 font-medium">{currentConfig.unit}</span>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Preview kết quả đã chọn */}
                            <div className="pt-2.5 border-t border-zinc-800 flex items-center justify-between text-xs">
                              <span className="text-zinc-400">Rank thực tế đã chọn:</span>
                              <span className="text-amber-300 font-extrabold text-sm">{verifiedRank || 'Chưa chọn'}</span>
                            </div>
                          </div>
                        );
                      })()
                    )}
                  </div>

                  {/* Ảnh chụp màn hình game chứng minh */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Ảnh chụp màn hình sảnh chờ làm bằng chứng <span className="text-rose-400">*</span>
                    </label>
                    {proofImage ? (
                      <div className="relative rounded-xl overflow-hidden border border-zinc-700 aspect-video bg-black/50 group">
                        <img
                          src={proofImage}
                          alt="Proof"
                          onClick={() => setPreviewOpen(true)}
                          className="w-full h-full object-contain cursor-zoom-in"
                        />
                        <button
                          type="button"
                          onClick={() => setPreviewOpen(true)}
                          title="Phóng to ảnh"
                          className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-black/70 hover:bg-black/90 text-white text-[11px] font-semibold flex items-center gap-1 backdrop-blur-md transition-colors cursor-pointer"
                        >
                          <ZoomIn className="w-3.5 h-3.5" /> Phóng to
                        </button>
                        <button
                          type="button"
                          onClick={() => setProofImage('')}
                          title="Xóa ảnh"
                          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 text-white hover:bg-rose-600 flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-zinc-800 hover:border-amber-500/50 rounded-xl cursor-pointer bg-zinc-950/40 transition-colors">
                        {uploading ? (
                          <Loader2 className="w-6 h-6 animate-spin text-amber-400 mb-2" />
                        ) : (
                          <Upload className="w-6 h-6 text-zinc-400 mb-2" />
                        )}
                        <span className="text-xs font-medium text-zinc-300">
                          {uploading ? 'Đang tải ảnh...' : 'Nhấp để tải ảnh chụp màn hình game'}
                        </span>
                        <span className="text-[10px] text-zinc-500 mt-0.5">
                          Hỗ trợ JPG, PNG (tối đa 5MB)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          disabled={uploading}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {/* Ghi chú */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Ghi chú thêm cho khách hàng
                    </label>
                    <textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={
                        isValorant
                          ? 'VD: Tài khoản vào sảnh thực tế đang ở Gold 2 (15 RR), cần bù thêm phí theo bảng giá...'
                          : isAov
                          ? 'VD: Tài khoản vào sảnh đã ở Tinh Anh 4 sao, cần bù thêm phí theo bảng giá...'
                          : 'VD: Tài khoản vào game thực tế đang ở Bạc II (20 LP), cần bù thêm phí theo bảng giá...'
                      }
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-base sm:text-xs text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none transition-colors resize-none"
                    />
                  </div>

                  {/* Báo giá điều chỉnh cho khách hàng (Tự động tính theo bậc/sao từng game) */}
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                        <Calculator className="w-4 h-4" />
                        <span>Báo giá điều chỉnh cho khách hàng</span>
                      </div>
                      {isTargetExceeded ? (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-medium">
                          Rank đã vượt mục tiêu
                        </span>
                      ) : autoCalcInfo && autoCalcInfo.totalUnits > 0 ? (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-medium">
                          Cần cày {autoCalcInfo.totalUnits} {autoCalcInfo.unitLabel}
                        </span>
                      ) : null}
                    </div>

                    {/* Trường hợp Rank thực tế đã đạt/vượt mốc mục tiêu */}
                    {isTargetExceeded && (
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs space-y-1.5 text-amber-300">
                        <div className="font-bold text-amber-200 flex items-center gap-1.5">
                          <Zap size={14} className="text-amber-400 shrink-0" />
                          <span>Rank thực tế đã đạt hoặc vượt mốc mục tiêu ({targetRank})</span>
                        </div>
                        <p className="text-zinc-300 text-[11.5px] leading-relaxed">
                          Tài khoản không cần cày tiếp lên mốc cũ. Khách hàng sẽ nhận được thông báo để chọn: <strong>Hủy đơn hoàn cọc 100%</strong> hoặc <strong>Gửi lại tài khoản khác đúng rank ban đầu</strong>.
                        </p>
                      </div>
                    )}

                    {/* Chi tiết tài chính tính toán tự động theo nghiệp vụ */}
                    {!isTargetExceeded && autoCalcInfo && autoCalcInfo.totalUnits > 0 && (() => {
                      const serviceVal = autoCalcInfo.totalPrice;
                      const fee = Math.round(serviceVal * 0.02);
                      const totalVal = serviceVal + fee;
                      const reqDep = Math.round(totalVal * 0.4);
                      const paidDep = depositAmount || Math.round((orderTotal || 12240) * 0.4);
                      const addDep = Math.max(0, reqDep - paidDep);
                      const remBal = totalVal - reqDep;

                      return (
                        <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-xs space-y-1.5">
                          <div className="flex justify-between items-center gap-2 text-zinc-400">
                            <span className="min-w-0">Khoảng cách leo rank mới:</span>
                            <span className="font-bold text-amber-300 whitespace-nowrap shrink-0">
                              {autoCalcInfo.totalUnits} {autoCalcInfo.unitLabel}
                            </span>
                          </div>
                          <div className="flex justify-between items-center gap-2 text-zinc-400">
                            <span className="min-w-0">Giá trị dịch vụ mới:</span>
                            <span className="font-mono text-zinc-200 whitespace-nowrap shrink-0">
                              {serviceVal.toLocaleString('vi-VN')} đ (Phí 2%: {fee.toLocaleString('vi-VN')} đ)
                            </span>
                          </div>
                          <div className="flex justify-between items-center gap-2 text-zinc-400">
                            <span className="min-w-0">Tổng giá trị đơn hàng mới:</span>
                            <span className="font-mono font-bold text-white whitespace-nowrap shrink-0">{totalVal.toLocaleString('vi-VN')} đ</span>
                          </div>
                          <div className="flex justify-between items-center gap-2 text-zinc-400">
                            <span className="min-w-0">Tiền cọc yêu cầu (40%):</span>
                            <span className="font-mono text-zinc-300 whitespace-nowrap shrink-0">{reqDep.toLocaleString('vi-VN')} đ</span>
                          </div>
                          <div className="flex justify-between items-center gap-2 text-zinc-400">
                            <span className="min-w-0">Khách đã đặt cọc:</span>
                            <span className="font-mono text-emerald-400 whitespace-nowrap shrink-0">{paidDep.toLocaleString('vi-VN')} đ</span>
                          </div>
                          <div className="flex justify-between items-center gap-2 text-amber-400 font-bold pt-1.5 border-t border-zinc-800">
                            <span className="min-w-0">Khách cần bù cọc:</span>
                            <span className="font-mono text-amber-300 text-sm whitespace-nowrap shrink-0">+{addDep.toLocaleString('vi-VN')} đ</span>
                          </div>
                          <div className="flex justify-between items-center gap-2 text-[11px] text-zinc-500">
                            <span className="min-w-0">Còn lại sau khi hoàn thành:</span>
                            <span className="font-mono text-zinc-400 whitespace-nowrap shrink-0">{remBal.toLocaleString('vi-VN')} đ</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                  </div>

                  {/* Buttons */}
                  <div className="flex flex-wrap items-center justify-end gap-2.5 p-4 sm:p-6 pt-3 sm:pt-4 border-t border-zinc-800 shrink-0">
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={submitting}
                      className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || uploading}
                      className="flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {isTargetExceeded ? 'Gửi báo cáo sai lệch Rank' : 'Gửi báo cáo & Yêu cầu bù phí'}
                      </span>
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      <ImageLightbox
        isOpen={previewOpen && Boolean(proofImage)}
        src={proofImage}
        alt="Xem trước ảnh bằng chứng"
        title="Xem trước ảnh bằng chứng"
        subtitle={verifiedRank ? `Rank thực tế: ${verifiedRank}` : undefined}
        onClose={() => setPreviewOpen(false)}
      />
    </>
  );
}
