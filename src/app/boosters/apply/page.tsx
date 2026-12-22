// src/app/boosters/apply/page.tsx
'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  Loader2, CheckCircle2, ShieldAlert, ChevronRight, ChevronLeft, ChevronDown, Gamepad2,
  AlertTriangle, Trophy, ChevronsUpDown, Check, CloudUpload, 
  X, Eraser, Download, DoorOpen, Landmark,
  ShieldCheck, Zap, Sparkles, Lock, ArrowRight, Wallet, UserCheck, Flame,
  FileSignature, Copy, CheckCheck, ExternalLink, Shield, BadgeCheck, Eye, RefreshCw
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import SignatureCanvas from 'react-signature-canvas';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import Navbar from '@/components/Navbar';
import Banner from '@/components/home/Banner';
import { cn } from '@/lib/utils';
import BankSelectModal from './bank-select-modal';

const DRAFT_STORAGE_KEY = 'leorank_booster_apply_draft';

// Danh sách tựa game thế mạnh chính được hỗ trợ
const GAME_OPTIONS = [
  {
    code: 'LOL',
    name: 'Liên Minh Huyền Thoại',
    short: 'LMHT',
    currentRankPlaceholder: 'Ví dụ: Cao Thủ 350 LP / Thách Đấu',
    highestRankPlaceholder: 'Ví dụ: Thách Đấu 1100 LP / Top 500',
    trackerLabel: 'Link Hồ Sơ Hoặc Tên Ingame (OP.GG / Riot ID)',
    trackerPlaceholder: 'Ví dụ: TênIngame#VN2 hoặc link https://www.op.gg/summoners/vn/...',
    trackerHint: 'Nhập Riot ID (Tên#Tag) hoặc dán link OP.GG để đối soát',
  },
  {
    code: 'VALORANT',
    name: 'VALORANT',
    short: 'VAL',
    currentRankPlaceholder: 'Ví dụ: Immortal 3 / Radiant',
    highestRankPlaceholder: 'Ví dụ: Radiant #120 / Top 500',
    trackerLabel: 'Link Hồ Sơ Hoặc Riot ID (Tracker.gg)',
    trackerPlaceholder: 'Ví dụ: TênIngame#TAG hoặc link https://tracker.gg/valorant/profile/...',
    trackerHint: 'Nhập Riot ID (Tên#Tag) hoặc link Tracker.gg để đối soát',
  },
  {
    code: 'AOV',
    name: 'Liên Quân Mobile',
    short: 'LQMB',
    currentRankPlaceholder: 'Ví dụ: Chiến Tướng 50 Sao',
    highestRankPlaceholder: 'Ví dụ: Thách Đấu 100 Sao',
    trackerLabel: 'Tên Ingame Hoặc Open ID Garena',
    trackerPlaceholder: 'Ví dụ: Tên ingame, ID Garena hoặc link trang cá nhân...',
    trackerHint: 'Cung cấp tên tài khoản ingame hoặc Open ID Garena để ban quản trị kiểm tra',
  },
  {
    code: 'TFT',
    name: 'Đấu Trường Chân Lý (TFT)',
    short: 'ĐTCL',
    currentRankPlaceholder: 'Ví dụ: Đại Cao Thủ 450 LP',
    highestRankPlaceholder: 'Ví dụ: Thách Đấu 950 LP / Top 100',
    trackerLabel: 'Link Hồ Sơ Hoặc Tên Ingame (Tactics.tools / Riot ID)',
    trackerPlaceholder: 'Ví dụ: TênIngame#VN2 hoặc link Tactics.tools / OP.GG TFT...',
    trackerHint: 'Nhập Riot ID hoặc link Tactics.tools / OP.GG TFT để đối soát',
  },
  {
    code: 'CS2',
    name: 'Counter-Strike 2',
    short: 'CS2',
    currentRankPlaceholder: 'Ví dụ: 20,000 Premier / Faceit Level 10',
    highestRankPlaceholder: 'Ví dụ: 25,000+ Premier / Top Leaderboard',
    trackerLabel: 'Link Profile Hoặc Steam ID / Faceit',
    trackerPlaceholder: 'Ví dụ: Steam ID, tên tài khoản Faceit hoặc link CSStats...',
    trackerHint: 'Nhập link CSStats, Faceit hoặc Steam Profile công khai',
  },
  {
    code: 'DOTA2',
    name: 'Dota 2',
    short: 'DOTA2',
    currentRankPlaceholder: 'Ví dụ: Divine 5 / Immortal',
    highestRankPlaceholder: 'Ví dụ: Immortal Top 1000',
    trackerLabel: 'Link Hồ Sơ Hoặc Friend ID Steam / Dotabuff',
    trackerPlaceholder: 'Ví dụ: Friend ID Dota 2 hoặc link Dotabuff / Stratz...',
    trackerHint: 'Nhập Friend ID Dota 2 hoặc link Dotabuff / Stratz',
  },
  {
    code: 'OVERWATCH2',
    name: 'Overwatch 2',
    short: 'OW2',
    currentRankPlaceholder: 'Ví dụ: Master 2 / Grandmaster',
    highestRankPlaceholder: 'Ví dụ: Top 500 GM1',
    trackerLabel: 'BattleTag Hoặc Link Career Profile',
    trackerPlaceholder: 'Ví dụ: BattleTag#1234 hoặc link Career Profile...',
    trackerHint: 'Nhập BattleTag hoặc link hồ sơ Overwatch công khai',
  },
  {
    code: 'OTHER',
    name: 'Tựa Game Khác',
    short: 'Khác',
    currentRankPlaceholder: 'Ví dụ: Bậc xếp hạng cao nhất hiện tại của bạn',
    highestRankPlaceholder: 'Ví dụ: Mốc rank kỷ lục bạn từng đạt được',
    trackerLabel: 'Tên Ingame Hoặc Link Tra Cứu Trình Độ',
    trackerPlaceholder: 'Ví dụ: Tên Ingame, ID tài khoản hoặc link hồ sơ bất kỳ...',
    trackerHint: 'Nhập tên nhân vật trong game hoặc link chứng minh trình độ',
  },
];

// 6 Cam kết nghề nghiệp BẮT BUỘC 100% đối với Booster trên LeoRank
const COMMITMENTS = [
  { id: 'tool', title: 'Không sử dụng phần mềm thứ ba', desc: 'Tuyệt đối không sử dụng tool, script, hack, bot hay bất kỳ phần mềm can thiệp gian lận nào trong quá trình thi đấu.' },
  { id: 'security', title: 'Bảo mật tài khoản khách hàng', desc: 'Bảo mật thông tin đăng nhập, không tự ý đổi mật khẩu, không tiêu xài tài nguyên ingame (Tinh Hoa Lam, RP, Quân Huy, VP, Radianite, Vàng, Vé quay...) của khách.' },
  { id: 'private', title: 'Giữ kín thông tin & Ẩn danh tuyệt đối', desc: 'Không chat trong trận, không kết bạn, không trả lời tin nhắn bạn bè của khách, luôn bật chế độ bảo mật hoặc Offline khi thực hiện đơn hàng.' },
  { id: 'stream', title: 'Quy tắc Livestream (nếu có)', desc: 'Chỉ livestream khi khách hàng có đăng ký gói add-on xem trực tiếp và tuân thủ che tên tài khoản ingame của khách.' },
  { id: 'penalty', title: 'Cam kết bồi thường vi phạm', desc: 'Chịu trách nhiệm bồi thường 100% nếu gây ra sự cố khóa tài khoản do lỗi chủ quan của Booster.' },
  { id: 'deposit', title: 'Quy chế Escrow & Không phá đơn', desc: 'Tuyệt đối không lôi kéo khách giao dịch ngoài sàn né phí Escrow; nhận đơn có trách nhiệm, không tự ý bỏ đơn giữa chừng.' },
];

const DEFAULT_AGREEMENTS: Record<string, boolean> = {
  tool: true,
  security: true,
  private: true,
  stream: true,
  penalty: true,
  deposit: true,
};

// Form Validation Schema
const formSchema = z.object({
  fullName: z.string({ message: "Vui lòng nhập họ và tên" }).min(2, "Họ tên quá ngắn (tối thiểu 2 ký tự)"),
  phoneNumber: z.string({ message: "Vui lòng nhập số điện thoại" }).regex(/^[0-9]{10,11}$/, "Số điện thoại không hợp lệ (10-11 số)"),
  facebookUrl: z.string({ message: "Vui lòng nhập link Facebook" })
    .min(3, "Vui lòng nhập link Facebook")
    .refine((val) => {
      const trimmed = (val || '').trim();
      return /^(https?:\/\/)?(www\.)?(facebook\.com|fb\.com)\/.+$/i.test(trimmed);
    }, "Link Facebook không hợp lệ (ví dụ: facebook.com/username hoặc fb.com/username)"),
  discordTag: z.string({ message: "Vui lòng nhập Discord Tag" }).min(3, "Discord Tag không hợp lệ"),
  primaryGame: z.string({ message: "Vui lòng chọn game thế mạnh chính" }).min(1, "Vui lòng chọn game thế mạnh chính"),
  customGameName: z.string().optional(),
  currentRank: z.string({ message: "Vui lòng nhập Rank hiện tại" }).min(1, "Vui lòng nhập Rank hiện tại"),
  highestRank: z.string({ message: "Vui lòng nhập Rank cao nhất từng đạt" }).min(1, "Vui lòng nhập Rank cao nhất từng đạt"),
  opggLink: z.string({ message: "Vui lòng nhập link hoặc tên Ingame/ID thi đấu" }).min(2, "Vui lòng nhập link hoặc tên Ingame/ID thi đấu"),
  rankImageUrl: z.string({ message: "Vui lòng tải lên ảnh bằng chứng rank" }).min(1, "Vui lòng tải lên ảnh bằng chứng rank"),
  bankName: z.string({ message: "Vui lòng chọn ngân hàng thụ hưởng" }).min(1, "Vui lòng chọn ngân hàng thụ hưởng"),
  bankAccountName: z.string({ message: "Vui lòng nhập tên chủ tài khoản" }).min(1, "Vui lòng nhập tên chủ tài khoản"),
  bankAccountNumber: z.string({ message: "Vui lòng nhập số tài khoản ngân hàng" }).min(1, "Vui lòng nhập số tài khoản ngân hàng"),
  agreementSigned_name: z.string({ message: "Vui lòng ký tên xác nhận" }),
  signatureImage: z.string().optional(),
  contractUrl: z.string().optional(),
  billImageUrl: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.primaryGame === 'OTHER') {
    if (!data.customGameName || data.customGameName.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Vui lòng nhập tên tựa game bạn muốn đăng ký (tối thiểu 2 ký tự)",
        path: ["customGameName"],
      });
    }
  }
});

type FormData = z.infer<typeof formSchema>;

interface Bank {
  id: number;
  name: string;
  code: string;
  shortName: string;
  logo: string;
}

interface AdminSettings {
  adminBank: { bankName: string; accountNumber: string; accountHolder: string };
  depositConfig: { depositRequired: boolean; depositAmount: number };
  platformName: string;
}

export default function BoosterApplyPage() {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingRank, setIsUploadingRank] = useState(false);
  const [isUploadingBill, setIsUploadingBill] = useState(false);
  const [rankImageFile, setRankImageFile] = useState<File | null>(null);
  const [billImageFile, setBillImageFile] = useState<File | null>(null);
  const [rankImagePreview, setRankImagePreview] = useState<string | null>(null);
  const [billImagePreview, setBillImagePreview] = useState<string | null>(null);
  const [agreements, setAgreements] = useState<Record<string, boolean>>(DEFAULT_AGREEMENTS);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const router = useRouter();

  // Bank State
  const [banks, setBanks] = useState<Bank[]>([]);
  const [isBankOpen, setIsBankOpen] = useState(false);
  const [contractDate, setContractDate] = useState<Date | null>(null);
  const [isAlreadyBooster, setIsAlreadyBooster] = useState(false);
  const [showResignModal, setShowResignModal] = useState(false);
  
  // PDF Preview State (Client-Side Blob Modal)
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [isPreviewingPdf, setIsPreviewingPdf] = useState(false);

  // Signature Ref & State
  const sigCanvas = useRef<any>(null);
  const sigContainerRef = useRef<HTMLDivElement | null>(null);
  const [sigCanvasWidth, setSigCanvasWidth] = useState(560);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const hasNotifiedPaymentRef = useRef(false);

  // Sync SignatureCanvas pixel width to its container width for 1:1 touch coordinates
  useEffect(() => {
    if (step !== 2) return;
    const container = sigContainerRef.current;
    if (!container) return;

    const updateWidth = () => {
      const measured = Math.max(260, Math.floor(container.clientWidth));
      setSigCanvasWidth((prev) => (Math.abs(prev - measured) > 2 ? measured : prev));
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const measured = Math.max(260, Math.floor(entry.contentRect.width));
          setSigCanvasWidth((prev) => (Math.abs(prev - measured) > 2 ? measured : prev));
        }
      });
      observer.observe(container);
      return () => observer.disconnect();
    }
  }, [step]);

  const isCanvasEmpty = useCallback(() => {
    if (!sigCanvas.current || typeof sigCanvas.current.isEmpty !== 'function') {
      return true;
    }
    try {
      return sigCanvas.current.isEmpty();
    } catch {
      return true;
    }
  }, []);

  // Admin Settings State
  const [adminSettings, setAdminSettings] = useState<AdminSettings>({
    adminBank: { bankName: '', accountNumber: '', accountHolder: '' },
    depositConfig: { depositRequired: false, depositAmount: 0 },
    platformName: 'LeoRank Esports Platform'
  });

  // Existing Booster Application
  const [existingApp, setExistingApp] = useState<any | null>(null);
  const [loadingExistingApp, setLoadingExistingApp] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [currentUsername, setCurrentUsername] = useState('');
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);

  const { register, handleSubmit, watch, trigger, setValue, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: 'onChange',
    defaultValues: {
      primaryGame: 'LOL',
    }
  });

  const selectedGame = watch('primaryGame') || 'LOL';
  const customGameName = watch('customGameName');
  const currentGameConfig = GAME_OPTIONS.find(g => g.code === selectedGame) || GAME_OPTIONS[0];
  const displayGameName = selectedGame === 'OTHER' 
    ? (customGameName?.trim() || 'Tựa game khác') 
    : `${currentGameConfig.name} (${currentGameConfig.short})`;

  const fullName = watch('fullName');
  const signature = watch('agreementSigned_name');
  const selectedBankName = watch('bankName');
  const rankImageUrl = watch('rankImageUrl');
  const billImageUrl = watch('billImageUrl');
  const phoneNumber = watch('phoneNumber');

  // Copy helper
  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success(`Đã sao chép: ${text}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Fetch Banks
  useEffect(() => {
    fetch('https://api.vietqr.io/v2/banks')
      .then(res => res.json())
      .then(data => setBanks(data.data || []))
      .catch(err => console.error("Failed to fetch banks", err));
  }, []);

  // Set contract date on client
  useEffect(() => {
    setContractDate(new Date());
  }, []);

  // Fetch Existing Booster Application (nếu người dùng đã từng nộp)
  useEffect(() => {
    const userToken = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    setToken(userToken);
    setAuthChecked(true);
    if (!userToken) {
      setLoadingExistingApp(false);
      return;
    }
    fetch('/api/boosters/my-application', {
      headers: { Authorization: `Bearer ${userToken}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.application) {
          setExistingApp(data.application);
          if (data.application.paymentStatus === 'PAID' || data.application.depositStatus === 'paid') {
            hasNotifiedPaymentRef.current = true;
          }
        }
      })
      .catch((err) => console.error('Failed to fetch existing booster application', err))
      .finally(() => setLoadingExistingApp(false));
  }, []);

  // Polling đối soát thanh toán tự động mỗi 3 giây (chỉ chạy khi CHƯA thanh toán và ở Bước 3 hoặc pending)
  useEffect(() => {
    const isPaid = existingApp?.paymentStatus === 'PAID' || existingApp?.depositStatus === 'paid';
    const shouldPoll = Boolean(token && !isPaid && (step === 3 || (existingApp && existingApp.status === 'pending')));
    if (!shouldPoll) return;

    let isMounted = true;
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/boosters/payment-status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (data?.success && data.isPaid && isMounted) {
          if (!hasNotifiedPaymentRef.current) {
            hasNotifiedPaymentRef.current = true;
            toast.success("Thanh toán thành công!", {
              id: "booster-payment-success",
              description: `Hệ thống SePay đã khớp ${Number(data.paidAmount || 50000).toLocaleString('vi-VN')} đ phí kích hoạt quyền Booster!`,
            });
          }
          setExistingApp((prev: any) => ({
            ...(prev || {}),
            paymentStatus: 'PAID',
            depositStatus: 'paid',
            applicationStatus: 'PENDING_REVIEW',
            status: 'pending',
            paidAmount: data.paidAmount,
          }));
          clearInterval(interval);
        }
      } catch (err) {
        console.warn("Lỗi kiểm tra trạng thái thanh toán", err);
      }
    }, 3000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [token, step, existingApp?.status, existingApp?.paymentStatus, existingApp?.depositStatus]);

  // Fetch Admin Settings
  useEffect(() => {
    const fetchAdminSettings = async () => {
      try {
        const res = await fetch(`/api/settings/public?t=${Date.now()}`, { cache: 'no-store' });
        const data = await res.json();
        const settings = data?.settings || (Array.isArray(data) ? data.reduce((acc: any, curr: any) => ({ ...acc, [curr.key]: curr.value }), {}) : data) || {};

        const depositConfig = settings.booster_registration_config || settings.boosterRegistrationConfig;
        const adminBankRaw = settings.ADMIN_BANK_INFO || {};
        const bankName = adminBankRaw.bankName || settings.bank_id || 'MB';
        const accountNumber = adminBankRaw.accountNumber || settings.bank_account_no || '';
        const accountHolder = adminBankRaw.accountHolder || settings.bank_account_name || '';

        setAdminSettings(prev => ({
          ...prev,
          adminBank: {
            bankName: bankName || prev.adminBank.bankName,
            accountNumber: accountNumber || prev.adminBank.accountNumber,
            accountHolder: accountHolder || prev.adminBank.accountHolder,
          },
          depositConfig: depositConfig ? {
            depositRequired: Boolean(depositConfig.depositRequired),
            depositAmount: Number(depositConfig.depositAmount) || 50000,
          } : prev.depositConfig
        }));
      } catch (error) {
        console.error("Failed to fetch admin settings", error);
      }
    };
    fetchAdminSettings();

    // Check user role & username
    const checkUserRole = () => {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          if (user.role === 'BOOSTER') setIsAlreadyBooster(true);
          if (user.username) setCurrentUsername(user.username);
        } catch {}
      }
    };
    checkUserRole();
  }, []);

  // Khôi phục bản nháp từ localStorage hoặc hồ sơ bị từ chối
  useEffect(() => {
    if (loadingExistingApp || (existingApp && existingApp.status === 'pending')) return;
    try {
      const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === 'object') {
          if (parsed.fullName) setValue('fullName', parsed.fullName);
          if (parsed.phoneNumber) setValue('phoneNumber', parsed.phoneNumber);
          if (parsed.facebookUrl) setValue('facebookUrl', parsed.facebookUrl);
          if (parsed.discordTag) setValue('discordTag', parsed.discordTag);
          if (parsed.primaryGame) setValue('primaryGame', parsed.primaryGame);
          if (parsed.customGameName) setValue('customGameName', parsed.customGameName);
          if (parsed.currentRank) setValue('currentRank', parsed.currentRank);
          if (parsed.highestRank) setValue('highestRank', parsed.highestRank);
          if (parsed.opggLink) setValue('opggLink', parsed.opggLink);
          if (parsed.bankName) setValue('bankName', parsed.bankName);
          if (parsed.bankAccountNumber) setValue('bankAccountNumber', parsed.bankAccountNumber);
          if (parsed.bankAccountName) setValue('bankAccountName', parsed.bankAccountName);
          if (parsed.agreementSigned_name) setValue('agreementSigned_name', parsed.agreementSigned_name);
          setAgreements(DEFAULT_AGREEMENTS);
          if (parsed.signatureDataUrl) setSignatureDataUrl(parsed.signatureDataUrl);
          setHasRestoredDraft(true);
          return;
        }
      }

      // Nếu hồ sơ trước đó bị từ chối và chưa có bản nháp mới, tự động điền thông tin cũ để người dùng chỉnh sửa
      if (existingApp && existingApp.status === 'rejected') {
        if (existingApp.fullName) setValue('fullName', existingApp.fullName);
        if (existingApp.phoneNumber) setValue('phoneNumber', existingApp.phoneNumber);
        if (existingApp.facebookUrl) setValue('facebookUrl', existingApp.facebookUrl);
        if (existingApp.discordTag) setValue('discordTag', existingApp.discordTag);
        if (existingApp.primaryGame) setValue('primaryGame', existingApp.primaryGame);
        if (existingApp.customGameName) setValue('customGameName', existingApp.customGameName);
        if (existingApp.currentRank) setValue('currentRank', existingApp.currentRank);
        if (existingApp.highestRank) setValue('highestRank', existingApp.highestRank);
        if (existingApp.opggLink) setValue('opggLink', existingApp.opggLink);
        if (existingApp.bankName) setValue('bankName', existingApp.bankName);
        if (existingApp.bankAccountNumber) setValue('bankAccountNumber', existingApp.bankAccountNumber);
        if (existingApp.bankAccountName) setValue('bankAccountName', existingApp.bankAccountName);
        if (existingApp.agreementSigned_name) setValue('agreementSigned_name', existingApp.agreementSigned_name);
      }
    } catch (e) {
      console.warn("Failed to restore draft from localStorage", e);
    }
  }, [loadingExistingApp, existingApp, setValue]);

  // Tự động lưu bản nháp vào localStorage
  const formValues = watch();
  useEffect(() => {
    if (loadingExistingApp || (existingApp && existingApp.status === 'pending')) return;
    const timer = setTimeout(() => {
      try {
        const draftData = {
          fullName: formValues.fullName,
          phoneNumber: formValues.phoneNumber,
          facebookUrl: formValues.facebookUrl,
          discordTag: formValues.discordTag,
          primaryGame: formValues.primaryGame,
          customGameName: formValues.customGameName,
          currentRank: formValues.currentRank,
          highestRank: formValues.highestRank,
          opggLink: formValues.opggLink,
          bankName: formValues.bankName,
          bankAccountNumber: formValues.bankAccountNumber,
          bankAccountName: formValues.bankAccountName,
          agreementSigned_name: formValues.agreementSigned_name,
          agreements: DEFAULT_AGREEMENTS,
          signatureDataUrl,
          updatedAt: Date.now(),
        };
        // Chỉ lưu khi đã có ít nhất họ tên hoặc SĐT
        if (draftData.fullName || draftData.phoneNumber) {
          localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftData));
        }
      } catch (e) {
        console.warn("Failed to auto-save draft", e);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [formValues, agreements, signatureDataUrl, loadingExistingApp, existingApp]);

  const handleClearDraft = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    reset();
    setAgreements(DEFAULT_AGREEMENTS);
    setSignatureDataUrl(null);
    if (sigCanvas.current && typeof sigCanvas.current.clear === 'function') {
      sigCanvas.current.clear();
    }
    setRankImageFile(null);
    setRankImagePreview(null);
    setBillImageFile(null);
    setBillImagePreview(null);
    setHasRestoredDraft(false);
    toast.info("Đã xóa bản nháp thành công.");
  };

  // 3-STEP WORKFLOW CHUẨN MỰC
  const STEPS = [
    { id: 1, title: 'Hồ sơ & Chuyên môn', shortTitle: 'Hồ sơ', subtitle: 'Thông tin cá nhân, Game & Ngân hàng' },
    { id: 2, title: 'Cam kết & Hợp đồng', shortTitle: 'Hợp đồng', subtitle: '6 cam kết nghề nghiệp & Chữ ký số' },
    { id: 3, title: 'Kích hoạt & Nộp đơn', shortTitle: 'Nộp đơn', subtitle: 'Xác thực thanh toán & Nộp hồ sơ' },
  ];

  // 6 Cam kết nghề nghiệp là điều khoản tiên quyết bắt buộc 100% đối với toàn bộ Booster
  const allAgreementsChecked = true;
  const isNameMatch = signature && fullName && signature.trim().toLowerCase() === fullName.trim().toLowerCase();
  const isSignatureValid = isNameMatch && (Boolean(signatureDataUrl) || !isCanvasEmpty());

  const clearSignature = () => {
    if (sigCanvas.current && typeof sigCanvas.current.clear === 'function') {
      sigCanvas.current.clear();
    }
    setSignatureDataUrl(null);
  };

  const saveSignature = () => {
    if (!isCanvasEmpty() && sigCanvas.current && typeof sigCanvas.current.getCanvas === 'function') {
      const data = sigCanvas.current.getCanvas().toDataURL('image/png');
      setSignatureDataUrl(data);
      const sigImg = document.getElementById('contract-b-signature-img') as HTMLImageElement;
      if (sigImg) sigImg.src = data;
    }
  };

  // Stepper handlers
  const nextStep = async () => {
    let fieldsToValidate: (keyof FormData)[] = [];
    if (step === 1) {
      fieldsToValidate = [
        'fullName', 'phoneNumber', 'facebookUrl', 'discordTag',
        'primaryGame', 'currentRank', 'highestRank', 'opggLink', 'rankImageUrl',
        'bankName', 'bankAccountName', 'bankAccountNumber'
      ];
      if (watch('primaryGame') === 'OTHER') {
        fieldsToValidate.push('customGameName');
      }
    }
    if (step === 2) {
      if (!isNameMatch) {
        toast.error("Họ tên đối chiếu chưa khớp", {
          description: `Vui lòng nhập chính xác họ tên đối chiếu khớp với: ${fullName}`
        });
        return;
      }
      if (!signatureDataUrl && isCanvasEmpty()) {
        toast.error("Thiếu chữ ký", {
          description: "Vui lòng ký tên vào khung chữ ký điện tử bên dưới."
        });
        return;
      }
      // Lưu lại chữ ký nếu vừa ký xong
      saveSignature();
    }

    if (fieldsToValidate.length > 0) {
      const isValid = await trigger(fieldsToValidate);
      if (!isValid) return;
    }

    setStep(prev => prev + 1);
    window.scrollTo({ top: 200, behavior: 'smooth' });
  };

  const prevStep = () => {
    setStep(prev => prev - 1);
    window.scrollTo({ top: 200, behavior: 'smooth' });
  };

  const toggleAgreement = (_id: string) => {
    toast.info("Cam kết bắt buộc 100%", {
      description: "6 cam kết nghề nghiệp là điều khoản tiên quyết bắt buộc đối với toàn bộ Booster để bảo vệ quyền lợi và bảo mật tài khoản khách hàng."
    });
  };

  // QR Code Generation: Sử dụng chuẩn vietqr.app với template=qronly&showinfo=false cho mã QR thuần túy, to rõ và tối ưu quét di động
  const cleanUsernameTag = (currentUsername || phoneNumber || 'USER').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const transferContent = `BAPLY${cleanUsernameTag}`;
  const qrBankName = adminSettings.adminBank.bankName || 'MBBank';
  const qrAccNumber = adminSettings.adminBank.accountNumber || '0000716679906';
  const qrHolder = adminSettings.adminBank.accountHolder || 'TRAN VAN CHIEN';
  const qrAmount = adminSettings.depositConfig.depositAmount || 50000;
  const qrCodeUrl = `https://vietqr.app/img?bank=${encodeURIComponent(qrBankName)}&acc=${encodeURIComponent(qrAccNumber)}&template=qronly&amount=${qrAmount}&des=${encodeURIComponent(transferContent)}&showinfo=false&holder=${encodeURIComponent(qrHolder)}`;

  // Upload Handlers (Deferred Upload - Tải lên cục bộ 0ms, chỉ upload Cloudinary khi nộp đơn chính thức)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File quá lớn", { description: "Vui lòng chọn ảnh dung lượng dưới 5MB" });
      return;
    }

    setRankImageFile(file);
    const localUrl = URL.createObjectURL(file);
    setRankImagePreview(localUrl);
    setValue('rankImageUrl', localUrl, { shouldValidate: true });
    toast.success("Đã chọn ảnh minh chứng Rank");
  };

  const handleBillUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File quá lớn", { description: "Vui lòng chọn ảnh dung lượng dưới 5MB" });
      return;
    }

    setBillImageFile(file);
    const localUrl = URL.createObjectURL(file);
    setBillImagePreview(localUrl);
    setValue('billImageUrl', localUrl, { shouldValidate: true });
    toast.success("Đã chọn ảnh Bill chuyển khoản");
  };

  const uploadSingleFile = async (file: File, folder: string = 'general'): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    if (!res.ok) throw new Error("Không thể tải ảnh lên hệ thống. Vui lòng thử lại.");
    const data = await res.json();
    return data.url;
  };

  // PDF Contract Generation (Đảm bảo gắn chữ ký Bên B chuẩn xác)
  const generateContractBlob = async (): Promise<Blob | null> => {
    const contractElement = document.getElementById('contract-template');
    if (!contractElement) return null;

    try {
      // 1. Đồng bộ chữ ký trực tiếp từ canvas vào DOM trước khi chụp canvas
      let currentSig = signatureDataUrl;
      if (!isCanvasEmpty() && sigCanvas.current && typeof sigCanvas.current.getCanvas === 'function') {
        currentSig = sigCanvas.current.getCanvas().toDataURL('image/png');
        setSignatureDataUrl(currentSig);
      }
      
      const sigImg = document.getElementById('contract-b-signature-img') as HTMLImageElement;
      if (sigImg && currentSig) {
        sigImg.src = currentSig;
        if (!sigImg.complete) {
          await new Promise((resolve) => {
            sigImg.onload = resolve;
            sigImg.onerror = resolve;
          });
        }
        if (typeof sigImg.decode === 'function') {
          try { await sigImg.decode(); } catch {}
        }
      }

      await new Promise((r) => setTimeout(r, 80));

      const canvas = await html2canvas(contractElement, { 
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          const styles = clonedDoc.getElementsByTagName('style');
          const links = clonedDoc.getElementsByTagName('link');
          for (let i = styles.length - 1; i >= 0; i--) { styles[i].remove(); }
          for (let i = links.length - 1; i >= 0; i--) { 
            if (links[i].rel === 'stylesheet') links[i].remove(); 
          }
          if (currentSig) {
            const clonedImg = clonedDoc.getElementById('contract-b-signature-img') as HTMLImageElement;
            if (clonedImg) {
              clonedImg.src = currentSig;
              clonedImg.style.display = 'block';
              clonedImg.style.visibility = 'visible';
            }
          }
        }
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      if (pdfHeight <= 297) {
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      } else {
        // Hỗ trợ chia trang nếu tài liệu dài hơn 1 trang A4
        let position = 0;
        let heightLeft = pdfHeight;
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= 297;
        while (heightLeft > 0) {
          position = heightLeft - pdfHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfHeight);
          heightLeft -= 297;
        }
      }
      return pdf.output('blob');
    } catch (error) {
      console.error("Lỗi tạo hợp đồng:", error);
      toast.error("Lỗi tạo hợp đồng", { description: error instanceof Error ? error.message : "Vui lòng thử lại" });
      return null;
    }
  };

  // Preview bản khai trực tiếp tại Client bằng Blob URL (0 Cloudinary cost, không upload nháp)
  const handlePreviewContract = async () => {
    if (!isNameMatch) {
      toast.error("Họ tên đối chiếu chưa khớp với họ tên khai báo ở Bước 1.");
      return;
    }
    if (!signatureDataUrl && isCanvasEmpty()) {
      toast.error("Vui lòng ký tên vào khung chữ ký điện tử.");
      return;
    }

    saveSignature();
    setIsPreviewingPdf(true);
    toast.info("Đang khởi tạo bản xem trước hợp đồng PDF...");

    try {
      const blob = await generateContractBlob();
      if (blob) {
        const localBlobUrl = window.URL.createObjectURL(blob);
        setPreviewPdfUrl(localBlobUrl);
      }
    } finally {
      setIsPreviewingPdf(false);
    }
  };

  const handleDownloadDraftPdf = async () => {
    const blob = await generateContractBlob();
    if (blob) {
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Ban_Khai_Hop_Dong_${fullName || 'Booster'}.pdf`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Đã tải xuống bản khai hợp đồng dự thảo (.pdf)!");
    }
  };

  const generateAndUploadContract = async (): Promise<{ url: string, blob: Blob } | null> => {
    const pdfBlob = await generateContractBlob();
    if (!pdfBlob) return null;

    try {
      const formData = new FormData();
      const cleanFileName = `contract_${Date.now()}.pdf`;
      formData.append('file', pdfBlob, cleanFileName);
      formData.append('resource_type', 'raw');
      formData.append('folder', 'booster-contracts');
      
      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      if (!uploadRes.ok) throw new Error("Upload hợp đồng thất bại");
      
      const uploadData = await uploadRes.json();
      return { url: uploadData.url, blob: pdfBlob };
    } catch (error) {
      console.error("Lỗi upload hợp đồng:", error);
      toast.error("Lỗi upload hợp đồng", { description: error instanceof Error ? error.message : "Vui lòng thử lại" });
      return null;
    }
  };

  const handleDownloadExistingPdf = async (url: string, suggestedName?: string) => {
    try {
      toast.info("Đang xử lý tải xuống hợp đồng PDF...");
      // Proxy qua /media/ để tránh lỗi CORS
      const proxyUrl = url.replace('https://res.cloudinary.com/dgepbbgpb/', '/media/');
      const res = await fetch(proxyUrl);
      if (!res.ok) throw new Error("Không thể tải file từ máy chủ");
      const blob = await res.blob();
      const pdfBlob = new Blob([blob], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      let safeName = (suggestedName || 'Hop_Dong_Booster.pdf').trim().replace(/[/\\?%*:|"<>]/g, '_');
      if (!safeName.toLowerCase().endsWith('.pdf')) {
        safeName += '.pdf';
      }
      link.download = safeName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      toast.success(`Đã tải xuống: ${safeName}`);
    } catch (err: any) {
      console.warn("Direct blob download failed, falling back to window.open", err);
      window.open(url, '_blank');
    }
  };

  const onSubmit = async (data: FormData) => {
    if (adminSettings.depositConfig.depositRequired && !billImageUrl && !billImageFile) {
      toast.error("Thiếu ảnh Bill chuyển khoản", {
        description: "Vui lòng tải lên ảnh Bill chuyển khoản phí kích hoạt quyền Booster."
      });
      return;
    }

    setIsSubmitting(true);
    try {
      saveSignature();
      await new Promise(resolve => setTimeout(resolve, 100));

      toast.info("Đang xử lý tải lên hồ sơ & chứng từ bảo mật...");

      // 1. Upload ảnh Rank lên Cloudinary theo đúng thư mục nghiệp vụ
      let finalRankUrl = data.rankImageUrl;
      if (rankImageFile) {
        toast.info("Đang tải ảnh minh chứng Rank...");
        finalRankUrl = await uploadSingleFile(rankImageFile, 'booster-ranks');
      }

      // 2. Upload ảnh Bill lên Cloudinary (nếu có phí)
      let finalBillUrl = data.billImageUrl;
      if (billImageFile) {
        toast.info("Đang tải ảnh Bill chuyển khoản...");
        finalBillUrl = await uploadSingleFile(billImageFile, 'booster-bills');
      }

      // 3. Tạo và Upload Hợp Đồng PDF chính thức lên Cloudinary
      toast.info("Đang khởi tạo & lưu trữ hợp đồng điện tử pháp lý...");
      const result = await generateAndUploadContract();
      if (!result) throw new Error("Không thể tạo hợp đồng. Vui lòng thử lại.");

      const normalizedFb = data.facebookUrl.trim().startsWith('http')
        ? data.facebookUrl.trim()
        : `https://${data.facebookUrl.trim()}`;

      const resolvedPrimaryGame = (data.primaryGame === 'OTHER' && data.customGameName?.trim()) 
        ? data.customGameName.trim() 
        : data.primaryGame;

      const token = localStorage.getItem('token');
      const res = await fetch('/api/boosters/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ 
          ...data, 
          primaryGame: resolvedPrimaryGame,
          facebookUrl: normalizedFb, 
          rankImageUrl: finalRankUrl,
          billImageUrl: finalBillUrl,
          contractUrl: result.url 
        }),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.message || resData.error || "Đăng ký thất bại");
      }

      // Xóa bản nháp trong localStorage sau khi nộp thành công
      localStorage.removeItem(DRAFT_STORAGE_KEY);

      toast.success(resData.message || "Nộp hồ sơ thành công!", {
        description: resData.isPaid 
          ? "Hồ sơ của bạn đang được Ban Quản Trị đối soát và xét duyệt."
          : "Hồ sơ đã lưu. Vui lòng hoàn tất thanh toán phí kích hoạt để được xét duyệt.",
      });
      
      const submittedApp = {
        fullName: data.fullName,
        phoneNumber: data.phoneNumber,
        facebookUrl: normalizedFb,
        discordTag: data.discordTag,
        primaryGame: resolvedPrimaryGame,
        customGameName: data.customGameName,
        currentRank: data.currentRank,
        highestRank: data.highestRank,
        opggLink: data.opggLink,
        bankName: data.bankName,
        bankAccountNumber: data.bankAccountNumber,
        bankAccountName: data.bankAccountName,
        agreementSigned_name: data.agreementSigned_name,
        rankImageUrl: finalRankUrl,
        billImageUrl: finalBillUrl,
        contractUrl: result.url,
        paymentCode: resData.paymentCode,
        paymentStatus: resData.paymentStatus || 'UNPAID',
        applicationStatus: resData.applicationStatus || 'PENDING_PAYMENT',
        depositStatus: resData.isPaid ? 'paid' : 'unpaid',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setExistingApp(submittedApp);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error: any) {
      toast.error("Lỗi gửi hồ sơ", {
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmResign = async () => {
    try {
      const res = await fetch('/api/boosters/resign', { method: 'POST' });
      if (res.ok) {
        toast.success("Đã hủy tư cách Booster thành công.");
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            user.role = 'CUSTOMER';
            localStorage.setItem('user', JSON.stringify(user));
            window.dispatchEvent(new Event('user-updated'));
          } catch {}
        }
        router.push('/dashboard');
      } else {
        throw new Error();
      }
    } catch {
      toast.error("Lỗi khi thực hiện yêu cầu.");
    }
    setShowResignModal(false);
  };

  // State: Đang tải thông tin hồ sơ
  if (loadingExistingApp) {
    return (
      <div className="min-h-screen bg-[#050608] text-white font-sans flex items-center justify-center p-4 relative overflow-hidden">
        <Navbar />
        <div className="fixed inset-0 bg-gradient-to-b from-cyan-600/10 via-transparent to-transparent pointer-events-none" />
        <div className="text-center space-y-4 relative z-10">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-400 mx-auto" />
          <h1 className="text-xl sm:text-2xl font-black text-white">
            Ứng Tuyển Booster Game Chuyên Nghiệp
          </h1>
          <p className="text-xs uppercase tracking-wider text-zinc-400 font-bold">Đang kiểm tra hồ sơ ứng tuyển...</p>
        </div>
      </div>
    );
  }

  // State: Yêu cầu đăng nhập tài khoản trước khi nộp hoặc theo dõi hồ sơ
  if (authChecked && !token) {
    return (
      <div className="min-h-screen bg-[#050608] text-white font-sans flex items-center justify-center p-4 relative overflow-hidden">
        <Navbar />
        <div className="fixed inset-0 bg-gradient-to-b from-amber-600/10 via-transparent to-transparent pointer-events-none" />
        <Card className="border-amber-500/30 bg-zinc-900/95 sm:bg-zinc-900/80 sm:backdrop-blur-2xl max-w-md w-full relative z-10 rounded-3xl p-4 sm:p-8 text-center space-y-5 shadow-2xl">
          <div className="mx-auto w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/30 shadow-[0_0_30px_rgba(245,158,11,0.2)]">
            <Lock className="w-8 h-8 text-amber-400" />
          </div>
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[11px] font-black uppercase tracking-wider mb-2">
              TUYỂN DỤNG BOOSTER
            </span>
            <h1 className="text-2xl font-black text-white">Ứng Tuyển Booster LEORANK GG</h1>
            <p className="text-zinc-400 text-xs sm:text-sm mt-2 leading-relaxed">
              Vui lòng đăng nhập tài khoản LeoRank để nộp hồ sơ ứng tuyển Booster hoặc theo dõi tiến độ xét duyệt hợp đồng của bạn.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <Button
              onClick={() => router.push('/login?redirect=/boosters/apply')}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black h-12 rounded-xl shadow-lg shadow-cyan-500/25 transition-all hover:scale-[1.02]"
            >
              Đăng Nhập Ngay
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push('/register')}
              className="w-full border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-white h-11 rounded-xl"
            >
              Chưa có tài khoản? Đăng ký
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // State: Already Booster
  if (isAlreadyBooster) {
    return (
      <div className="min-h-screen bg-[#050608] text-white font-sans selection:bg-cyan-500/30 relative overflow-x-clip flex flex-col">
        <Navbar />

        {/* Subtle Ambient Background */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-16 left-1/2 -translate-x-1/2 w-[520px] h-[320px] bg-cyan-500/12 blur-[120px] rounded-full" />
          <div className="absolute bottom-0 right-1/4 w-[360px] h-[240px] bg-emerald-500/10 blur-[110px] rounded-full" />
        </div>

        <main className="flex-1 flex items-center justify-center px-4 pt-20 pb-8 sm:pt-24 sm:pb-10 relative z-10">
          <div className="border border-white/10 bg-[#0B0E17]/95 backdrop-blur-2xl shadow-[0_24px_70px_rgba(0,0,0,0.75)] max-w-md w-full relative overflow-hidden rounded-3xl">
            {/* Top Gradient Accent Bar (ôm sát viền trên) */}
            <div className="h-1 w-full bg-gradient-to-r from-cyan-400 via-blue-500 to-emerald-400" />

            {/* Header */}
            <div className="text-center pt-7 pb-4 px-6">
              <div className="relative mx-auto w-16 h-16 mb-4 flex items-center justify-center">
                <div className="absolute inset-0 bg-cyan-500/25 blur-xl rounded-full" />
                <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 via-blue-600/15 to-emerald-500/20 border border-cyan-400/40 flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
                  <BadgeCheck className="w-8 h-8 text-cyan-300" />
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider mb-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Verified Pro Booster
              </div>

              <h2 className="text-2xl font-black text-white tracking-tight">
                Bạn Đang Là Booster
              </h2>
              <p className="text-zinc-400 text-xs sm:text-sm mt-2 leading-relaxed">
                Tài khoản của bạn đã được phê duyệt tư cách Booster chính thức trên sàn LeoRank. Bạn có thể cấu hình bảng giá, nhận đơn và kiếm thu nhập ngay.
              </p>
            </div>

            <div className="space-y-3 pt-2 pb-6 px-6">
              {/* Primary CTA */}
              <Button
                onClick={() => router.push('/booster/dashboard')}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold h-11 rounded-xl shadow-[0_8px_25px_rgba(6,182,212,0.3)] transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
              >
                <Trophy className="mr-2 h-4 w-4 shrink-0" />
                Vào Bàn Làm Việc Booster
              </Button>

              {/* Quick Shortcuts */}
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/booster/jobs')}
                  className="h-10 rounded-xl border-white/10 bg-zinc-900/70 hover:bg-zinc-800/90 hover:border-cyan-500/40 text-zinc-200 hover:text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Sàn Nhận Đơn
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/booster/services')}
                  className="h-10 rounded-xl border-white/10 bg-zinc-900/70 hover:bg-zinc-800/90 hover:border-cyan-500/40 text-zinc-200 hover:text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Cấu Hình Dịch Vụ
                </Button>
              </div>

              {/* Divider */}
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-white/10" />
                </div>
                <div className="relative flex justify-center text-[10px] font-semibold uppercase tracking-widest">
                  <span className="bg-[#0B0E17] px-3 text-zinc-500">Hoặc</span>
                </div>
              </div>

              {/* Danger Action */}
              <Button
                type="button"
                onClick={() => setShowResignModal(true)}
                className="w-full border border-rose-500/25 bg-rose-500/5 text-rose-400 hover:bg-rose-500/15 hover:border-rose-500/40 hover:text-rose-300 h-10 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                <DoorOpen className="mr-2 h-4 w-4 shrink-0" />
                Xin Nghỉ Việc (Về Tài Khoản Khách)
              </Button>
            </div>
          </div>
        </main>

        {/* Resign Confirmation Modal */}
        <Dialog open={showResignModal} onOpenChange={setShowResignModal}>
          <DialogContent className="bg-zinc-900 border-red-500/30 text-white sm:max-w-[425px] rounded-3xl max-h-[calc(100dvh-2rem)] overflow-y-auto p-4 sm:p-6">
            <DialogHeader className="pr-8">
              <DialogTitle className="text-xl text-red-400 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0" /> Hủy Quyền Booster
              </DialogTitle>
              <DialogDescription className="text-zinc-300 pt-3 text-sm">
                Bạn có chắc chắn muốn ngừng hoạt động với tư cách Booster trên hệ thống?
              </DialogDescription>
            </DialogHeader>
            
            <div className="bg-zinc-950 p-3.5 sm:p-4 rounded-xl border border-zinc-800 text-xs text-zinc-400 space-y-2">
              <p className="font-bold text-zinc-300">Sau khi xác nhận:</p>
              <ul className="list-disc pl-5 space-y-1 text-zinc-400">
                <li>Khoản tiền cọc (nếu có) sẽ được hoàn trả theo quy định</li>
                <li>Bạn sẽ không thể nhận thêm đơn hàng mới</li>
                <li>Tài khoản sẽ chuyển về giao diện Khách hàng</li>
              </ul>
            </div>

            <DialogFooter className="mt-4 flex flex-row gap-2">
              <Button variant="ghost" onClick={() => setShowResignModal(false)} className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white text-xs rounded-xl whitespace-nowrap">Hủy</Button>
              <Button onClick={confirmResign} className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl whitespace-nowrap">Xác nhận nghỉ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // State: Đã nộp đơn và đang chờ xét duyệt
  if (existingApp && existingApp.status === 'pending') {
    const gameConfig = GAME_OPTIONS.find(g => g.code === existingApp.primaryGame);
    const gameTitle = existingApp.primaryGame === 'OTHER'
      ? (existingApp.customGameName || 'Tựa game khác')
      : (gameConfig ? `${gameConfig.name} (${gameConfig.short})` : existingApp.primaryGame);

    return (
      <div className="min-h-screen bg-[#050608] text-zinc-100 font-sans selection:bg-cyan-500/30 overflow-x-hidden pt-28 pb-32">
        <Navbar />

        {/* Dynamic Ambient Background Glows */}
        <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.03] mix-blend-overlay" style={{ backgroundImage: 'url("/noise.png")' }}></div>
        <div className="hidden sm:block fixed top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-amber-600/15 via-yellow-600/10 to-transparent blur-[140px] pointer-events-none rounded-full" />
        <div className="hidden sm:block fixed bottom-0 right-0 w-[600px] h-[500px] bg-cyan-500/10 blur-[150px] pointer-events-none rounded-full" />

        <div className="relative z-10 container mx-auto px-3 sm:px-6 max-w-4xl">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase tracking-wider mb-4 sm:backdrop-blur-md shadow-[0_0_20px_rgba(245,158,11,0.2)]">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
              <span>Hồ Sơ Đang Chờ Phê Duyệt</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white mb-3 uppercase">
              Hồ Sơ Ứng Tuyển <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-amber-400 via-yellow-300 to-cyan-300 bg-clip-text text-transparent">
                Đang Được Xét Duyệt
              </span>
            </h1>

            <p className="text-zinc-400 max-w-2xl mx-auto text-xs sm:text-sm leading-relaxed">
              Cảm ơn bạn đã nộp hồ sơ gia nhập đội ngũ Booster LeoRank. Ban Quản Trị đang tiến hành đối soát thông tin tài khoản, bằng chứng rank và hợp đồng điện tử của bạn trong vòng 2 - 24 giờ làm việc.
            </p>
          </div>

          {/* Pending Info Card */}
          <div className="bg-zinc-900/95 sm:bg-zinc-900/80 border border-zinc-800 rounded-3xl p-3.5 sm:p-8 sm:backdrop-blur-2xl shadow-2xl space-y-5 sm:space-y-6">
            {/* Top Status Banner */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 sm:gap-4 p-3.5 sm:p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-black text-white flex flex-wrap items-center gap-2">
                    <span className="whitespace-nowrap">Mã Hồ Sơ:</span>
                    <span className="font-mono text-amber-300 whitespace-nowrap">#{existingApp._id ? existingApp._id.slice(-8).toUpperCase() : 'PENDING'}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/30 text-amber-300 text-[10px] font-black uppercase whitespace-nowrap shrink-0">
                      Đang xử lý
                    </span>
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Ngày gửi: {existingApp.createdAt ? new Date(existingApp.createdAt).toLocaleString('vi-VN') : 'Vừa xong'}
                  </div>
                </div>
              </div>

              {existingApp.contractUrl && (
                <button
                  type="button"
                  onClick={() => handleDownloadExistingPdf(existingApp.contractUrl!, `Hop_Dong_Booster_${existingApp.fullName || existingApp.agreementSigned_name || 'LEORANK'}.pdf`)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs transition-all shadow-lg shadow-amber-500/20 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4 shrink-0" /> Tải Hợp Đồng PDF Đã Ký (.pdf)
                </button>
              )}
            </div>

            {/* Payment Status Banner & QR Realtime */}
            {existingApp.paymentStatus === 'PAID' || existingApp.depositStatus === 'paid' ? (
              <div className="flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="text-xs min-w-0 flex-1">
                  {Number(existingApp.paidAmount || existingApp.depositAmount || 0) > 0 ? (
                    <>
                      <div className="font-bold uppercase tracking-wider text-emerald-300">
                        Đã Xác Nhận Thanh Toán Phí Kích Hoạt (
                        <span className="whitespace-nowrap">
                          {Number(existingApp.paidAmount || existingApp.depositAmount || 0).toLocaleString('vi-VN')} đ
                        </span>
                        )
                      </div>
                      <div className="text-zinc-400 mt-0.5">
                        Hệ thống SePay đã khớp giao dịch tự động. Hồ sơ đang nằm trong hàng đợi xét duyệt của Ban Quản Trị.
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-bold uppercase tracking-wider text-emerald-300">
                        Hồ Sơ Đã Được Tiếp Nhận (Miễn Phí Kích Hoạt)
                      </div>
                      <div className="text-zinc-400 mt-0.5">
                        Hồ sơ ứng tuyển Booster của bạn đã được gửi thành công và đang nằm trong hàng đợi xét duyệt của Ban Quản Trị.
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3 sm:p-6 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-4 sm:space-y-5">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="text-xs min-w-0 flex-1">
                    <div className="font-bold uppercase tracking-wider text-amber-300 text-sm">
                      Hồ Sơ Chờ Thanh Toán Phí Kích Hoạt (
                      <span className="whitespace-nowrap">
                        {Number(existingApp.depositAmount || 50000).toLocaleString('vi-VN')} đ
                      </span>
                      )
                    </div>
                    <div className="text-zinc-300 mt-1 leading-relaxed">
                      Để kích hoạt xét duyệt hồ sơ, vui lòng quét mã VietQR bên dưới. Hệ thống sẽ tự động đối soát và kích hoạt đơn ngay khi nhận được tiền.
                    </div>
                  </div>
                </div>

                {/* Big Clean QR Box */}
                <div className="flex flex-col items-center justify-center p-3 sm:p-6 rounded-2xl bg-zinc-950/90 border border-zinc-800 shadow-xl space-y-4">
                  <div className="relative w-48 h-48 sm:w-64 sm:h-64 bg-white p-3 rounded-3xl shrink-0 shadow-[0_0_35px_rgba(245,158,11,0.25)] border-2 border-amber-500/30 flex items-center justify-center">
                    <img
                      src={qrCodeUrl}
                      alt="VietQR Booster Fee"
                      className="w-full h-full object-contain"
                    />
                  </div>

                  {/* Mobile-optimized Full Width Content Copy Card */}
                  <div className="w-full max-w-sm space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 px-1 text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" /> Nội Dung Chuyển Khoản
                      </span>
                      <span className="text-[10px] text-amber-400/80 font-normal whitespace-nowrap">Bắt buộc chính xác</span>
                    </div>

                    <div 
                      onClick={() => handleCopy(transferContent, 'content')}
                      className="group flex items-center justify-between gap-2 p-3 rounded-2xl bg-zinc-900/90 border border-amber-500/30 hover:border-amber-400 transition-all cursor-pointer shadow-lg shadow-amber-500/5 active:scale-[0.98]"
                    >
                      <span className="font-mono font-black text-amber-400 text-sm sm:text-base tracking-wider truncate select-all min-w-0">
                        {transferContent}
                      </span>
                      <button
                        type="button"
                        className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 group-hover:bg-amber-500 group-hover:text-black text-amber-400 transition-all shrink-0 cursor-pointer flex items-center gap-1.5 text-xs font-bold whitespace-nowrap"
                        title="Sao chép nội dung"
                      >
                        {copiedField === 'content' ? (
                          <>
                            <CheckCheck size={15} className="text-emerald-400 group-hover:text-black shrink-0" />
                            <span className="text-emerald-400 group-hover:text-black">Đã chép</span>
                          </>
                        ) : (
                          <>
                            <Copy size={15} className="shrink-0" />
                            <span>Chép</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-zinc-500 px-1 pt-0.5">
                      <span className="min-w-0 truncate">{adminSettings.adminBank.bankName || 'MBBank'} - {adminSettings.adminBank.accountHolder}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(adminSettings.adminBank.accountNumber, 'accNum')}
                        className="text-cyan-400 hover:underline flex items-center gap-1 font-mono whitespace-nowrap shrink-0"
                      >
                        STK: {adminSettings.adminBank.accountNumber} <Copy size={11} className="shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Information Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Box 1: Thông tin liên hệ */}
              <div className="p-3.5 sm:p-5 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-3">
                <div className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 shrink-0" /> 1. Thông Tin Định Danh
                </div>
                <div className="space-y-2 text-xs text-zinc-300">
                  <div className="flex items-center justify-between gap-3 py-1 border-b border-zinc-800/50">
                    <span className="text-zinc-500 shrink-0">Họ và tên:</span>
                    <span className="font-bold text-white min-w-0 flex-1 text-right truncate">{existingApp.fullName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1 border-b border-zinc-800/50">
                    <span className="text-zinc-500 shrink-0">Số điện thoại:</span>
                    <span className="font-mono font-medium text-white min-w-0 flex-1 text-right truncate">{existingApp.phoneNumber}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1 border-b border-zinc-800/50">
                    <span className="text-zinc-500 shrink-0">Discord Tag:</span>
                    <span className="font-mono text-cyan-300 min-w-0 flex-1 text-right truncate">{existingApp.discordTag}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1">
                    <span className="text-zinc-500 shrink-0">Facebook:</span>
                    <a href={existingApp.facebookUrl} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline min-w-0 flex-1 text-right truncate">
                      {existingApp.facebookUrl}
                    </a>
                  </div>
                </div>
              </div>

              {/* Box 2: Trình độ & Game thế mạnh */}
              <div className="p-3.5 sm:p-5 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-3">
                <div className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-2">
                  <Trophy className="w-4 h-4 shrink-0" /> 2. Kỹ Năng & Tựa Game
                </div>
                <div className="space-y-2 text-xs text-zinc-300">
                  <div className="flex items-center justify-between gap-3 py-1 border-b border-zinc-800/50">
                    <span className="text-zinc-500 shrink-0">Game thế mạnh:</span>
                    <span className="font-bold text-white min-w-0 flex-1 text-right truncate">{gameTitle}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1 border-b border-zinc-800/50">
                    <span className="text-zinc-500 shrink-0">Rank hiện tại:</span>
                    <span className="font-bold text-cyan-400 min-w-0 flex-1 text-right truncate">{existingApp.currentRank}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1 border-b border-zinc-800/50">
                    <span className="text-zinc-500 shrink-0">Peak Rank cao nhất:</span>
                    <span className="font-bold text-purple-400 min-w-0 flex-1 text-right truncate">{existingApp.highestRank}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1">
                    <span className="text-zinc-500 shrink-0">Link tra cứu/Ingame:</span>
                    <a href={existingApp.opggLink?.startsWith('http') ? existingApp.opggLink : undefined} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline min-w-0 flex-1 text-right truncate font-mono">
                      {existingApp.opggLink}
                    </a>
                  </div>
                </div>
              </div>

              {/* Box 3: Tài khoản ngân hàng nhận tiền */}
              <div className="p-3.5 sm:p-5 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-3">
                <div className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                  <Landmark className="w-4 h-4 shrink-0" /> 3. Ngân Hàng Thụ Hưởng
                </div>
                <div className="space-y-2 text-xs text-zinc-300">
                  <div className="flex items-center justify-between gap-3 py-1 border-b border-zinc-800/50">
                    <span className="text-zinc-500 shrink-0">Ngân hàng:</span>
                    <span className="font-bold text-white min-w-0 flex-1 text-right truncate">{existingApp.bankName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1 border-b border-zinc-800/50">
                    <span className="text-zinc-500 shrink-0">Số tài khoản:</span>
                    <span className="font-mono font-bold text-emerald-400 min-w-0 flex-1 text-right truncate">{existingApp.bankAccountNumber}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1">
                    <span className="text-zinc-500 shrink-0">Chủ tài khoản:</span>
                    <span className="font-bold text-white uppercase min-w-0 flex-1 text-right truncate">{existingApp.bankAccountName}</span>
                  </div>
                </div>
              </div>

              {/* Box 4: Bằng chứng & Hồ sơ đính kèm */}
              <div className="p-3.5 sm:p-5 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-3">
                <div className="text-xs font-black uppercase tracking-wider text-purple-400 flex items-center gap-2">
                  <FileSignature className="w-4 h-4 shrink-0" /> 4. Tài Liệu Đính Kèm
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {existingApp.rankImageUrl && (
                    <a
                      href={existingApp.rankImageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5 text-cyan-400 shrink-0" /> Xem Ảnh Rank
                    </a>
                  )}
                  {existingApp.billImageUrl && (
                    <a
                      href={existingApp.billImageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Xem Bill Phí Kích Hoạt
                    </a>
                  )}
                  {existingApp.contractUrl && (
                    <button
                      type="button"
                      onClick={() => handleDownloadExistingPdf(existingApp.contractUrl!, `Hop_Dong_Booster_${existingApp.fullName || existingApp.agreementSigned_name || 'LEORANK'}.pdf`)}
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-400 shrink-0" /> Bản Khai Hợp Đồng PDF (.pdf)
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-zinc-800/80">
              <button
                type="button"
                onClick={() => setExistingApp(null)}
                className="text-xs text-zinc-500 hover:text-zinc-300 underline transition-colors cursor-pointer text-center sm:text-left"
              >
                Muốn cập nhật hoặc nộp lại đơn khác? Bấm vào đây
              </button>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                <Button
                  onClick={() => router.push('/profile')}
                  className="w-full sm:w-auto border border-zinc-700 bg-zinc-800 text-white hover:bg-zinc-700 hover:text-white text-xs font-bold rounded-xl h-11 whitespace-nowrap"
                >
                  Về Trang Cá Nhân
                </Button>
                <a
                  href="https://discord.com/users/733077895190413383"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 h-11 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition-all shadow-lg shadow-cyan-600/20 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" /> Liên Hệ Admin Qua Discord
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050608] text-zinc-100 font-sans selection:bg-cyan-500/30 overflow-x-hidden pt-28 pb-32">
      <Navbar />

      {/* Dynamic Ambient Background Glows */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.03] mix-blend-overlay" style={{ backgroundImage: 'url("/noise.png")' }}></div>
      <div className="hidden sm:block fixed top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-cyan-600/15 via-blue-600/10 to-transparent blur-[140px] pointer-events-none rounded-full" />
      <div className="hidden sm:block fixed bottom-0 right-0 w-[600px] h-[500px] bg-amber-500/10 blur-[150px] pointer-events-none rounded-full" />

      <div className="relative z-10 container mx-auto px-3 sm:px-6 max-w-4xl">
        <Banner className="mb-6 sm:mb-8" />
        
        {/* ========================================================================= */}
        {/* HERO HEADER SECTION                                                       */}
        {/* ========================================================================= */}
        <div className="text-center mb-10 sm:mb-12">
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-xs font-bold uppercase tracking-wider mb-4 backdrop-blur-md shadow-[0_0_20px_rgba(6,182,212,0.2)]">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>Gia Nhập Đội Ngũ Booster LeoRank Pro</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white mb-3 uppercase">
              Đăng Ký Trở Thành <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 bg-clip-text text-transparent">
                Booster Chuyên Nghiệp
              </span>
            </h1>

            <p className="text-zinc-400 max-w-2xl mx-auto text-xs sm:text-sm leading-relaxed mb-6">
              Kiếm thu nhập <b className="text-cyan-300 font-bold">20.000.000đ – 50.000.000đ+/tháng</b> từ đam mê và kỹ năng của bạn. Hợp đồng pháp lý minh bạch, chia sẻ doanh thu tới 85% và rút tiền tức thì 24/7.
            </p>

            {/* Notification if previous application was rejected */}
            {existingApp && existingApp.status === 'rejected' && (
              <div className="max-w-2xl mx-auto mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-left flex items-start gap-3 backdrop-blur-md">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-bold text-red-400 uppercase tracking-wider">Hồ Sơ Trước Đó Đã Bị Từ Chối</div>
                  <div className="text-zinc-300 mt-1">
                    Lý do: <span className="font-bold text-white">
                      {existingApp.adminRejectionReason && !existingApp.adminRejectionReason.includes('[Tự động]')
                        ? existingApp.adminRejectionReason
                        : (existingApp.note && !existingApp.note.includes('[Tự động]') ? existingApp.note : 'Hồ sơ chưa đạt tiêu chuẩn phê duyệt của Ban Quản Trị.')}
                    </span>
                  </div>
                  <div className="text-zinc-400 mt-1">
                    Bạn có thể cập nhật lại thông tin bên dưới và nộp lại hồ sơ để Ban Quản Trị xem xét lại.
                  </div>
                </div>
              </div>
            )}

            {/* Notification if draft was restored */}
            {hasRestoredDraft && (
              <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 px-3.5 py-2.5 rounded-2xl bg-cyan-950/60 border border-cyan-500/40 text-xs text-cyan-200 mb-6 sm:backdrop-blur-md max-w-2xl mx-auto">
                <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />
                <span className="min-w-0">Hệ thống đã tự động khôi phục dữ liệu bản nháp bạn đã nhập trước đó.</span>
                <button
                  type="button"
                  onClick={handleClearDraft}
                  className="text-red-400 hover:text-red-300 underline font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Xóa làm lại
                </button>
              </div>
            )}

            {/* 4 Booster Perks Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3 max-w-3xl mx-auto">
              <div className="p-2.5 sm:p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800/80 hover:border-cyan-500/40 transition-colors flex items-center gap-2 sm:gap-3 text-left min-w-0">
                <div className="p-2 sm:p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 shrink-0"><Wallet className="w-4 h-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-white truncate">80% – 85%</div>
                  <div className="text-[11px] text-zinc-400 truncate">Chiết khấu cao nhất</div>
                </div>
              </div>

              <div className="p-2.5 sm:p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800/80 hover:border-amber-500/40 transition-colors flex items-center gap-2 sm:gap-3 text-left min-w-0">
                <div className="p-2 sm:p-2.5 rounded-xl bg-amber-500/10 text-amber-400 shrink-0"><Zap className="w-4 h-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-white truncate">Rút Tiền 24/7</div>
                  <div className="text-[11px] text-zinc-400 truncate">Tự động trong 30s</div>
                </div>
              </div>

              <div className="p-2.5 sm:p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800/80 hover:border-emerald-500/40 transition-colors flex items-center gap-2 sm:gap-3 text-left min-w-0">
                <div className="p-2 sm:p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0"><ShieldCheck className="w-4 h-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-white truncate">Bảo Hộ Escrow</div>
                  <div className="text-[11px] text-zinc-400 truncate">100% không lo nợ tiền</div>
                </div>
              </div>

              <div className="p-2.5 sm:p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800/80 hover:border-purple-500/40 transition-colors flex items-center gap-2 sm:gap-3 text-left min-w-0">
                <div className="p-2 sm:p-2.5 rounded-xl bg-purple-500/10 text-purple-400 shrink-0"><FileSignature className="w-4 h-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-white truncate">Hợp Đồng Online</div>
                  <div className="text-[11px] text-zinc-400 truncate">Ký điện tử pháp lý</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* ========================================================================= */}
        {/* STEPPER PROGRESS BAR (3 Bước rõ ràng)                                     */}
        {/* ========================================================================= */}
        <div className="mb-6 sm:mb-10">
          <div className="flex items-center gap-1.5 sm:grid sm:grid-cols-3 sm:gap-4 p-1.5 bg-zinc-950/90 border border-zinc-800/80 rounded-2xl sm:backdrop-blur-md">
            {STEPS.map((s) => {
              const isActive = step >= s.id;
              const isCurrent = step === s.id;

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (s.id < step) setStep(s.id);
                  }}
                  disabled={s.id > step}
                  className={cn(
                    "flex items-center gap-1.5 sm:gap-3 px-2 py-2 sm:p-3 rounded-xl transition-all duration-300 text-left relative overflow-hidden",
                    isCurrent
                      ? "flex-1 min-w-0 sm:flex-none bg-gradient-to-r from-cyan-950/70 to-blue-950/60 border border-cyan-500/40 text-white shadow-lg shadow-cyan-950/40"
                      : isActive
                      ? "shrink-0 sm:shrink bg-zinc-900/60 text-zinc-300 hover:bg-zinc-900 cursor-pointer"
                      : "shrink-0 sm:shrink text-zinc-600 opacity-60 cursor-not-allowed"
                  )}
                >
                  <div
                    className={cn(
                      "w-6 h-6 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center font-mono text-xs font-black shrink-0 transition-colors",
                      isCurrent
                        ? "bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.6)]"
                        : isActive
                        ? "bg-zinc-800 text-cyan-400"
                        : "bg-zinc-900 text-zinc-600"
                    )}
                  >
                    {step > s.id ? <Check size={14} className="stroke-[3]" /> : s.id}
                  </div>
                  <div className="hidden sm:block min-w-0">
                    <div className={cn("text-xs font-black uppercase tracking-wider truncate", isCurrent ? "text-cyan-300" : "")}>
                      {s.title}
                    </div>
                    <div className="text-[10px] text-zinc-500 truncate">{s.subtitle}</div>
                  </div>
                  <span
                    className={cn(
                      "sm:hidden text-[11px] font-bold whitespace-nowrap",
                      isCurrent ? "font-black text-cyan-300 truncate" : "text-zinc-400"
                    )}
                  >
                    {s.shortTitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* FORM CONTENT CARD                                                         */}
        {/* ========================================================================= */}
        <Card className="border-zinc-800/80 bg-zinc-900/95 sm:bg-zinc-900/80 sm:backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] relative overflow-hidden rounded-3xl">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 via-blue-500 to-amber-500" />
          
          <CardContent className="p-3.5 sm:p-8">
            <form onSubmit={(e) => e.preventDefault()}>
              <AnimatePresence mode="wait">
                
                {/* ---------------- STEP 1: HỒ SƠ CÁ NHÂN & CHUYÊN MÔN THI ĐẤU ---------------- */}
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-8"
                  >
                    {/* 1.1 Thông tin định danh */}
                    <div className="space-y-4">
                      <div className="border-b border-zinc-800/80 pb-3">
                        <div className="inline-flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider mb-1">
                          <UserCheck className="w-4 h-4" />
                          Bước 1 / 3
                        </div>
                        <h3 className="text-xl font-black text-white">
                          Thông Tin Định Danh &amp; Liên Hệ
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Dữ liệu được mã hóa bảo mật 256-bit và chỉ dùng để đối soát giải ngân thu nhập của bạn.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                            <span>Họ và tên thật <span className="text-red-500 font-bold">*</span></span>
                            <span className="text-[10px] text-zinc-500 font-normal hidden sm:inline">Trùng thẻ ngân hàng</span>
                          </Label>
                          <Input 
                            {...register('fullName')} 
                            placeholder="Ví dụ: NGUYEN VAN A" 
                            className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-11 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition-all uppercase" 
                          />
                          {errors.fullName && <p className="text-red-400 text-xs mt-1">{errors.fullName.message}</p>}
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                            <span>Số điện thoại Zalo / SMS <span className="text-red-500 font-bold">*</span></span>
                            <span className="text-[10px] text-zinc-500 font-normal hidden sm:inline">Nhận đơn hàng gấp</span>
                          </Label>
                          <Input 
                            {...register('phoneNumber')} 
                            placeholder="Ví dụ: 0912345678" 
                            className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-11 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition-all font-mono" 
                          />
                          {errors.phoneNumber && <p className="text-red-400 text-xs mt-1">{errors.phoneNumber.message}</p>}
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                            <span>Link Facebook cá nhân <span className="text-red-500 font-bold">*</span></span>
                            <span className="text-[10px] text-zinc-500 font-normal hidden sm:inline">Xác thực uy tín</span>
                          </Label>
                          <Input 
                            {...register('facebookUrl')} 
                            placeholder="Ví dụ: facebook.com/username hoặc fb.com/..." 
                            className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-11 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition-all" 
                          />
                          {errors.facebookUrl && <p className="text-red-400 text-xs mt-1">{errors.facebookUrl.message}</p>}
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                            <span>Discord Tag <span className="text-red-500 font-bold">*</span></span>
                            <span className="text-[10px] text-zinc-500 font-normal hidden sm:inline">Nhận phòng chat đơn hàng</span>
                          </Label>
                          <Input 
                            {...register('discordTag')} 
                            placeholder="Ví dụ: username hoặc username#1234" 
                            className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-11 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition-all font-mono" 
                          />
                          {errors.discordTag && <p className="text-red-400 text-xs mt-1">{errors.discordTag.message}</p>}
                        </div>
                      </div>
                    </div>

                    {/* 1.2 Chuyên môn thi đấu */}
                    <div className="space-y-4 pt-2">
                      <div className="border-b border-zinc-800/80 pb-3">
                        <h3 className="text-base font-black text-white flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                          Kỹ Năng &amp; Tựa Game Thi Đấu
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Yêu cầu tối thiểu đạt mức rank Cao Thủ / Immortal / Radiant trở lên để đảm bảo tỷ lệ thắng &gt; 80%.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Tựa Game Thế Mạnh Chính */}
                        <div className="space-y-2 md:col-span-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                            <span className="flex items-center gap-1.5">
                              <Gamepad2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              Tựa Game Thế Mạnh Chính <span className="text-red-500 font-bold">*</span>
                            </span>
                            <span className="text-[10px] text-zinc-500 hidden sm:inline">Có thể bổ sung thêm game sau khi được duyệt</span>
                          </Label>
                          <div className="relative">
                            <select
                              {...register('primaryGame')}
                              className="w-full bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-white rounded-xl h-11 pl-4 pr-10 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition-all outline-none appearance-none cursor-pointer font-medium"
                            >
                              {GAME_OPTIONS.map((g) => (
                                <option key={g.code} value={g.code} className="bg-zinc-900 text-white py-2">
                                  {g.code === 'OTHER' ? 'Khác (Nhập tên tựa game khác)' : `${g.name} (${g.short})`}
                                </option>
                              ))}
                            </select>
                            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400">
                              <ChevronDown className="w-4 h-4" />
                            </div>
                          </div>
                          {errors.primaryGame && <p className="text-red-400 text-xs mt-1">{errors.primaryGame.message}</p>}
                        </div>

                        {/* Input nhập tên game nếu chọn Khác */}
                        {selectedGame === 'OTHER' && (
                          <div className="space-y-2 md:col-span-2 animate-in fade-in slide-in-from-top-2 duration-200">
                            <Label className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                              <span>Tên Tựa Game Của Bạn <span className="text-red-500 font-bold">*</span></span>
                              <span className="text-[10px] text-zinc-500 hidden sm:inline">Ví dụ: Naraka: Bladepoint, EA FC, PUBG, Apex Legends...</span>
                            </Label>
                            <Input 
                              {...register('customGameName')} 
                              placeholder="Nhập chính xác tên tựa game bạn muốn đăng ký thi đấu..." 
                              className="bg-zinc-950 border-cyan-500/40 text-white rounded-xl h-11 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition-all placeholder:text-zinc-600" 
                            />
                            {errors.customGameName && <p className="text-red-400 text-xs mt-1">{errors.customGameName.message}</p>}
                          </div>
                        )}

                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                            Bậc Rank Hiện Tại <span className="text-red-500 font-bold">*</span>
                          </Label>
                          <Input 
                            {...register('currentRank')} 
                            placeholder={currentGameConfig.currentRankPlaceholder}
                            className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-11 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition-all" 
                          />
                          {errors.currentRank && <p className="text-red-400 text-xs mt-1">{errors.currentRank.message}</p>}
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                            Bậc Rank Cao Nhất Từng Đạt <span className="text-red-500 font-bold">*</span>
                          </Label>
                          <Input 
                            {...register('highestRank')} 
                            placeholder={currentGameConfig.highestRankPlaceholder}
                            className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-11 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition-all" 
                          />
                          {errors.highestRank && <p className="text-red-400 text-xs mt-1">{errors.highestRank.message}</p>}
                        </div>

                        <div className="space-y-2 md:col-span-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                            <span>{currentGameConfig.trackerLabel} <span className="text-red-500 font-bold">*</span></span>
                            <span className="text-[10px] text-zinc-500 hidden sm:inline">{currentGameConfig.trackerHint}</span>
                          </Label>
                          <Input 
                            {...register('opggLink')} 
                            placeholder={currentGameConfig.trackerPlaceholder}
                            className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-11 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition-all font-mono" 
                          />
                          {errors.opggLink && <p className="text-red-400 text-xs mt-1">{errors.opggLink.message}</p>}
                        </div> 

                        {/* Rank Proof Screenshot */}
                        <div className="space-y-2 md:col-span-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                            <span>Ảnh Bằng Chứng Màn Hình Trong Game <span className="text-red-500 font-bold">*</span></span>
                            <span className="text-[10px] text-zinc-500 hidden sm:inline">Chụp rõ Ingame Name &amp; Bậc Rank</span>
                          </Label>
                          
                          <div className="relative group">
                            <input 
                              type="file" 
                              accept="image/*" 
                              onChange={handleImageUpload}
                              disabled={isUploadingRank}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20 disabled:cursor-not-allowed"
                            />
                            <div className={cn(
                              "border-2 border-dashed rounded-2xl p-3 sm:p-6 flex flex-col items-center justify-center gap-3 transition-all",
                              errors.rankImageUrl 
                                ? 'border-red-500/50 bg-red-500/5' 
                                : 'border-zinc-800 bg-zinc-950/70 hover:bg-zinc-950 hover:border-cyan-500/50'
                            )}>
                              {(rankImagePreview || rankImageUrl) ? (
                                <div className="relative w-full h-56 rounded-xl overflow-hidden border border-zinc-800 group-hover:opacity-80 transition-opacity">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={rankImagePreview || rankImageUrl} alt="Rank Proof" className="w-full h-full object-cover" />
                                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <span className="bg-cyan-500 text-black px-4 py-1.5 rounded-full text-xs font-black shadow-lg">
                                      Nhấn để thay đổi ảnh khác
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800 group-hover:scale-105 transition-transform shadow-inner">
                                    <CloudUpload className="w-8 h-8 text-cyan-400" />
                                  </div>
                                  <div className="text-center">
                                    <p className="text-xs sm:text-sm font-bold text-zinc-200">Kéo thả hoặc Nhấn để tải ảnh minh chứng Rank</p>
                                    <p className="text-xs text-zinc-500 mt-1">Hỗ trợ định dạng PNG, JPG, JPEG (Tối đa 5MB)</p>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          {errors.rankImageUrl && <p className="text-red-400 text-xs mt-1">{errors.rankImageUrl.message}</p>}
                        </div>
                      </div>
                    </div>

                    {/* 1.3 Ngân hàng nhận thù lao */}
                    <div className="space-y-4 pt-2">
                      <div className="border-b border-zinc-800/80 pb-3">
                        <h3 className="text-base font-black text-white flex items-center gap-2">
                          <Landmark className="w-4 h-4 text-emerald-400" />
                          Tài Khoản Ngân Hàng Thụ Hưởng Thu Nhập
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Tiền hoàn thành đơn cày thuê sẽ được giải ngân trực tiếp vào tài khoản này.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                            Ngân Hàng <span className="text-red-500 font-bold">*</span>
                          </Label>
                          
                          <div 
                            onClick={() => setIsBankOpen(true)}
                            className={cn(
                              "flex items-center justify-between w-full rounded-xl border px-3.5 py-2 text-sm cursor-pointer h-11 transition-all",
                              selectedBankName 
                                ? "border-cyan-500/50 bg-cyan-950/20 shadow-sm"
                                : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
                            )}
                          >
                            {selectedBankName ? (
                              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                                {banks.find(b => b.shortName === selectedBankName)?.logo ? (
                                  <img 
                                    src={banks.find(b => b.shortName === selectedBankName)?.logo} 
                                    alt="Bank Logo" 
                                    className="w-6 h-6 object-contain bg-white rounded p-0.5 shrink-0" 
                                  />
                                ) : (
                                  <Landmark className="w-4 h-4 text-cyan-400 shrink-0" />
                                )}
                                <span className="text-white font-bold text-xs truncate">{selectedBankName}</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-zinc-500 text-xs">
                                <Landmark className="w-4 h-4 text-zinc-600" />
                                <span>Chọn ngân hàng...</span>
                              </div>
                            )}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-zinc-400" />
                          </div>

                          <input type="hidden" {...register('bankName')} />
                          {errors.bankName && <p className="text-red-400 text-xs mt-1">{errors.bankName.message}</p>}
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                            Số Tài Khoản <span className="text-red-500 font-bold">*</span>
                          </Label>
                          <Input 
                            {...register('bankAccountNumber')} 
                            placeholder="Nhập số tài khoản..."
                            className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-11 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 font-mono transition-all" 
                          />
                          {errors.bankAccountNumber && <p className="text-red-400 text-xs mt-1">{errors.bankAccountNumber.message}</p>}
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                            Tên Chủ Tài Khoản <span className="text-red-500 font-bold">*</span>
                          </Label>
                          <Input 
                            {...register('bankAccountName')} 
                            placeholder="NGUYEN VAN A"
                            className="bg-zinc-950 border-zinc-800 text-white rounded-xl h-11 text-base sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 uppercase transition-all" 
                          />
                          {errors.bankAccountName && <p className="text-red-400 text-xs mt-1">{errors.bankAccountName.message}</p>}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* ---------------- STEP 2: CAM KẾT & KÝ HỢP ĐỒNG ĐIỆN TỬ ---------------- */}
                {step === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-8"
                  >
                    <div className="border-b border-zinc-800/80 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">
                          <Lock className="w-4 h-4" />
                          Bước 2 / 3
                        </div>
                        <h3 className="text-xl font-black text-white">
                          Cam Kết Nghề Nghiệp &amp; Ký Hợp Đồng Điện Tử
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Vui lòng gạt bật toàn bộ 6 cam kết và ký tên online để kích hoạt hồ sơ pháp lý đối tác.
                        </p>
                      </div>

                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-black uppercase tracking-wider shrink-0 self-start sm:self-auto shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>Bắt Buộc Cam Kết 100%</span>
                      </div>
                    </div>

                    {/* Commitments Switch List (Bắt buộc 100%) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                      {COMMITMENTS.map((item) => {
                        return (
                          <div 
                            key={item.id} 
                            onClick={() => toggleAgreement(item.id)}
                            className="p-3.5 sm:p-4 rounded-2xl border transition-all flex justify-between items-start gap-3 select-none bg-emerald-950/20 border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.1)] hover:border-emerald-500/60 cursor-pointer"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h4 className="text-xs font-bold text-emerald-300 flex items-center gap-2 min-w-0">
                                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                                  <span>{item.title}</span>
                                </h4>
                                <span className="text-[9px] uppercase font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 whitespace-nowrap shrink-0">
                                  Bắt buộc
                                </span>
                              </div>
                              <p className="text-[11px] text-zinc-400 mt-1.5 leading-relaxed">{item.desc}</p>
                            </div>
                            
                            {/* Locked Active Toggle Switch */}
                            <div
                              role="switch"
                              aria-checked={true}
                              className="w-11 h-6 rounded-full p-0.5 shrink-0 mt-0.5 relative flex items-center bg-emerald-500 shadow-md shadow-emerald-500/30"
                            >
                              <div className="w-5 h-5 rounded-full bg-white transition-transform duration-200 ease-in-out shadow-md translate-x-5 flex items-center justify-center">
                                <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Digital Signature Pad Box */}
                    <div className="bg-zinc-950 p-3 sm:p-6 rounded-2xl border border-zinc-800/80 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <Label className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                            <FileSignature className="w-4 h-4 text-cyan-400 shrink-0" />
                            <span>Chữ Ký Điện Tử Bên B (Booster) <span className="text-red-500 font-bold">*</span></span>
                          </Label>
                          <p className="text-xs text-zinc-400 mt-0.5">
                            Dùng chuột hoặc ngón tay để ký tên trực tiếp vào bảng bên dưới. Chữ ký sẽ được đóng dấu vào Hợp đồng.
                          </p>
                        </div>
                        <button 
                          type="button" 
                          onClick={clearSignature}
                          className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors self-start sm:self-auto border border-zinc-700 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Eraser size={13} className="shrink-0" /> Xóa Chữ Ký
                        </button>
                      </div>

                      {/* Canvas Container */}
                      <div className="border border-zinc-700/80 rounded-2xl bg-slate-50 overflow-hidden relative shadow-inner p-1">
                        <div ref={sigContainerRef} className="w-full">
                          <SignatureCanvas 
                            ref={sigCanvas}
                            penColor="#0f172a"
                            canvasProps={{ width: sigCanvasWidth, height: 176, className: 'sigCanvas w-full h-44 cursor-crosshair rounded-xl touch-none' }}
                            onEnd={saveSignature}
                          />
                        </div>
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none text-[11px] font-semibold text-slate-400 select-none whitespace-nowrap">
                          — Ký tên của bạn tại đây —
                        </div>
                      </div>

                      <div className="space-y-2 pt-2">
                        <Label className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                          <span>Nhập lại họ tên để đối chiếu chữ ký <span className="text-red-500 font-bold">*</span></span>
                          {fullName && (
                            <button
                              type="button"
                              onClick={() => setValue('agreementSigned_name', fullName, { shouldValidate: true })}
                              className="text-[11px] text-cyan-400 hover:underline cursor-pointer whitespace-nowrap"
                            >
                              Dùng tên: {fullName}
                            </button>
                          )}
                        </Label>
                        <Input 
                          {...register('agreementSigned_name')}
                          placeholder={`Ví dụ: ${fullName || 'NGUYEN VAN A'} (Phải khớp chính xác với họ tên Bước 1)`} 
                          className={cn(
                            "bg-zinc-900 border-zinc-800 text-white rounded-xl h-11 text-base sm:text-sm transition-all uppercase",
                            signature && !isNameMatch ? 'border-red-500 focus:border-red-500' : 
                            isNameMatch ? 'border-emerald-500 focus:border-emerald-500 text-emerald-300' : 'focus:border-cyan-400'
                          )}
                        />
                        {signature && !isNameMatch && (
                          <p className="text-red-400 text-xs mt-1">Họ tên đối chiếu không khớp với họ tên đã điền ở Bước 1 ({fullName}).</p>
                        )}
                      </div>

                      {/* Nút Xem Trước Hợp Đồng PDF (Client-side Blob) */}
                      <div className="pt-3 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="text-xs text-zinc-400">
                          Bản khai hợp đồng PDF được tạo trực tiếp trên trình duyệt của bạn (chưa tải lên máy chủ).
                        </div>
                        <Button
                          type="button"
                          onClick={handlePreviewContract}
                          disabled={isPreviewingPdf}
                          className="w-full sm:w-auto border border-cyan-500/50 bg-cyan-950/40 hover:bg-cyan-500 hover:text-black hover:border-cyan-400 text-cyan-300 text-xs font-black rounded-xl h-10 px-5 flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(6,182,212,0.2)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] hover:scale-[1.02] cursor-pointer"
                        >
                          {isPreviewingPdf ? <Loader2 className="w-4 h-4 animate-spin text-inherit" /> : <Eye className="w-4 h-4 text-inherit" />}
                          <span>Xem Trước Bản Khai Hợp Đồng PDF</span>
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* ---------------- STEP 3: KÍCH HOẠT QUYỀN BOOSTER & HOÀN TẤT NỘP HỒ SƠ ---------------- */}
                {step === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div className="border-b border-zinc-800/80 pb-4">
                      <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
                        <ShieldCheck className="w-4 h-4" />
                        Bước 3 / 3
                      </div>
                      <h3 className="text-xl font-black text-white">
                        Kích Hoạt Quyền Booster &amp; Nộp Hồ Sơ
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Kiểm tra lại toàn bộ thông tin đã điền, hoàn tất kích hoạt (nếu có) và xác nhận nộp hồ sơ.
                      </p>
                    </div>

                    {/* Summary Info Card - Modern Responsive Tile Grid */}
                    <div className="bg-zinc-950 p-3 sm:p-6 rounded-2xl border border-zinc-800/80 space-y-3.5">
                      <div className="text-xs font-black uppercase tracking-wider text-cyan-400 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-900 pb-2.5">
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          Tóm Tắt Hồ Sơ Ứng Tuyển
                        </span>
                        <span className="text-[10px] text-zinc-500 font-normal whitespace-nowrap shrink-0">Bước 1 – Bước 2</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        <div className="p-2.5 sm:p-3 rounded-xl bg-zinc-900/70 border border-zinc-800/60 flex flex-col justify-center min-w-0">
                          <span className="text-[10px] sm:text-[11px] text-zinc-500 font-medium">Họ và tên</span>
                          <span className="text-xs sm:text-sm font-bold text-white truncate mt-0.5" title={fullName}>{fullName || 'N/A'}</span>
                        </div>
                        <div className="p-2.5 sm:p-3 rounded-xl bg-zinc-900/70 border border-zinc-800/60 flex flex-col justify-center min-w-0">
                          <span className="text-[10px] sm:text-[11px] text-zinc-500 font-medium">Số điện thoại</span>
                          <span className="text-xs sm:text-sm font-mono font-bold text-white truncate mt-0.5">{phoneNumber || 'N/A'}</span>
                        </div>
                        <div className="p-2.5 sm:p-3 rounded-xl bg-zinc-900/70 border border-zinc-800/60 flex flex-col justify-center min-w-0">
                          <span className="text-[10px] sm:text-[11px] text-zinc-500 font-medium">Tựa game chính</span>
                          <span className="text-xs sm:text-sm font-bold text-cyan-300 truncate mt-0.5">{displayGameName}</span>
                        </div>
                        <div className="p-2.5 sm:p-3 rounded-xl bg-zinc-900/70 border border-zinc-800/60 flex flex-col justify-center min-w-0">
                          <span className="text-[10px] sm:text-[11px] text-zinc-500 font-medium">Rank hiện tại / Peak</span>
                          <span className="text-xs sm:text-sm font-bold text-amber-400 truncate mt-0.5" title={`${watch('currentRank')} / ${watch('highestRank')}`}>
                            {watch('currentRank')} / {watch('highestRank')}
                          </span>
                        </div>
                        <div className="p-2.5 sm:p-3 rounded-xl bg-zinc-900/70 border border-zinc-800/60 flex flex-col justify-center col-span-2 sm:col-span-1 min-w-0">
                          <span className="text-[10px] sm:text-[11px] text-zinc-500 font-medium">Ngân hàng nhận</span>
                          <span className="text-xs sm:text-sm font-mono font-bold text-emerald-400 truncate mt-0.5" title={`${selectedBankName} - ${watch('bankAccountNumber')}`}>
                            {selectedBankName} - {watch('bankAccountNumber')}
                          </span>
                        </div>
                        <div className="p-2.5 sm:p-3 rounded-xl bg-zinc-900/70 border border-zinc-800/60 flex flex-col justify-center col-span-2 sm:col-span-1 min-w-0">
                          <span className="text-[10px] sm:text-[11px] text-zinc-500 font-medium">Pháp lý &amp; Chữ ký</span>
                          <span className="text-xs sm:text-sm font-bold text-emerald-400 flex items-center gap-1.5 mt-0.5 min-w-0">
                            <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span className="truncate">6 Cam kết, Đã ký Bên B</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Registration Fee Section (VietQR + Bill Upload nếu Admin bật) */}
                    {adminSettings.depositConfig.depositRequired ? (
                      <div className="bg-amber-950/20 border border-amber-500/30 rounded-3xl p-3 sm:p-6 space-y-4 sm:space-y-5">
                        <div className="text-center space-y-1.5">
                          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-black uppercase tracking-wider">
                            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                            Phí Kích Hoạt Quyền Booster
                          </div>
                          <h4 className="font-black text-white text-lg sm:text-xl whitespace-nowrap">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(adminSettings.depositConfig.depositAmount)}
                          </h4>
                          <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
                            Quét mã VietQR bên dưới để thanh toán phí kích hoạt. Hệ thống SePay sẽ tự động đối soát giao dịch và chuyển hồ sơ sang hàng chờ xét duyệt.
                          </p>
                        </div>

                        {/* Centered Large QR Code Box */}
                        <div className="flex flex-col items-center justify-center p-3 sm:p-6 rounded-2xl bg-zinc-950/90 border border-zinc-800 shadow-xl space-y-4">
                          <div className="relative w-48 h-48 sm:w-64 sm:h-64 bg-white p-3 rounded-3xl shrink-0 shadow-[0_0_35px_rgba(245,158,11,0.25)] border-2 border-amber-500/30 flex items-center justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={qrCodeUrl} alt="QR Chuyển khoản" className="w-full h-full object-contain" />
                          </div>

                          {/* Mobile-optimized Full Width Content Copy Card */}
                          <div className="w-full max-w-sm space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 px-1 text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                              <span className="flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" /> Nội Dung Chuyển Khoản
                              </span>
                              <span className="text-[10px] text-amber-400/80 font-normal whitespace-nowrap">Bắt buộc chính xác</span>
                            </div>

                            <div 
                              onClick={() => handleCopy(transferContent, 'content')}
                              className="group flex items-center justify-between gap-2 p-3 rounded-2xl bg-zinc-900/90 border border-amber-500/30 hover:border-amber-400 transition-all cursor-pointer shadow-lg shadow-amber-500/5 active:scale-[0.98]"
                            >
                              <span className="font-mono font-black text-amber-400 text-sm sm:text-base tracking-wider truncate select-all min-w-0">
                                {transferContent}
                              </span>
                              <button
                                type="button"
                                className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 group-hover:bg-amber-500 group-hover:text-black text-amber-400 transition-all shrink-0 cursor-pointer flex items-center gap-1.5 text-xs font-bold whitespace-nowrap"
                                title="Sao chép nội dung"
                              >
                                {copiedField === 'content' ? (
                                  <>
                                    <CheckCheck size={15} className="text-emerald-400 group-hover:text-black shrink-0" />
                                    <span className="text-emerald-400 group-hover:text-black">Đã chép</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy size={15} className="shrink-0" />
                                    <span>Chép</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-zinc-500 px-1 pt-0.5">
                              <span className="min-w-0 truncate">{adminSettings.adminBank.bankName || 'MBBank'} - {adminSettings.adminBank.accountHolder}</span>
                              <button
                                type="button"
                                onClick={() => handleCopy(adminSettings.adminBank.accountNumber, 'accNum')}
                                className="text-cyan-400 hover:underline flex items-center gap-1 font-mono whitespace-nowrap shrink-0"
                              >
                                STK: {adminSettings.adminBank.accountNumber} <Copy size={11} className="shrink-0" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Upload Bill */}
                        <div className="pt-2">
                          <Label className="text-xs font-bold text-zinc-300 mb-2 block">
                            Tải lên ảnh Bill chuyển khoản <span className="text-zinc-500 font-normal">(Tùy chọn nếu muốn đối soát nhanh)</span>
                          </Label>
                          <div className="flex items-center gap-3">
                            <div className="relative group flex-1">
                              <input 
                                type="file" 
                                accept="image/*" 
                                onChange={handleBillUpload}
                                disabled={isUploadingBill}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20 disabled:cursor-not-allowed"
                              />
                              <div className={cn(
                                "border border-dashed rounded-xl p-3 flex items-center justify-center gap-2 transition-all",
                                (billImagePreview || billImageUrl) ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-zinc-800 bg-zinc-950 hover:bg-zinc-900'
                              )}>
                                {(billImagePreview || billImageUrl) ? (
                                  <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold">
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>Đã chọn ảnh Bill chuyển khoản</span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-zinc-400">Nhấn để tải lên ảnh Bill chuyển khoản...</span>
                                )}
                              </div>
                            </div>
                            {(billImagePreview || billImageUrl) && (
                              <a href={billImagePreview || billImageUrl || '#'} target="_blank" rel="noreferrer" className="shrink-0 w-11 h-11 rounded-xl border border-zinc-800 overflow-hidden block">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={billImagePreview || billImageUrl} alt="Bill" className="w-full h-full object-cover" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
                        <CheckCircle2 className="text-emerald-400 shrink-0 mt-0.5 w-5 h-5" />
                        <div>
                          <h4 className="font-black text-emerald-300 text-sm">Đặc Quyền: Miễn Phí Đăng Ký Booster</h4>
                          <p className="text-xs text-zinc-400 mt-1">
                            Hệ thống hiện đang áp dụng chính sách <b className="text-emerald-300">miễn phí kích hoạt quyền Booster</b> cho các ứng viên đăng ký trong đợt này. Bạn không cần thanh toán bất kỳ khoản phí nào để gia nhập đội ngũ Booster!
                          </p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Navigation Buttons: Responsive column-reverse on mobile, row on desktop */}
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-8 pt-6 border-t border-zinc-800/80">
                {step > 1 ? (
                  <Button 
                    type="button" 
                    onClick={prevStep} 
                    className="w-full sm:w-auto border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 hover:text-white font-bold text-xs h-12 px-6 rounded-xl transition-all cursor-pointer"
                  >
                    <ChevronLeft className="mr-1.5 h-4 w-4" /> Quay Lại
                  </Button>
                ) : <div className="hidden sm:block" />}

                {step < 3 ? (
                  <Button 
                    type="button" 
                    onClick={nextStep} 
                    className="w-full sm:w-auto bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs h-12 px-8 rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all hover:scale-[1.01] cursor-pointer"
                  >
                    <span>Tiếp Theo Bước {step + 1}</span>
                    <ChevronRight className="ml-1.5 h-4 w-4" />
                  </Button>
                ) : (
                  <Button 
                    type="button" 
                    onClick={() => handleSubmit(onSubmit)()}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white font-black text-xs sm:text-sm h-12 px-8 rounded-xl shadow-[0_0_30px_rgba(16,185,129,0.4)] transition-all hover:scale-[1.01] cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Đang Xử Lý Nộp Hồ Sơ...
                      </>
                    ) : (
                      <>
                        <BadgeCheck className="mr-2 h-4 w-4" />
                        Xác Nhận Nộp Hồ Sơ Ứng Tuyển
                      </>
                    )}
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* ========================================================================= */}
      {/* HIDDEN CONTRACT TEMPLATE FOR PDF GENERATION (Render an toàn cho canvas)     */}
      {/* ========================================================================= */}
      <div style={{ position: 'fixed', left: '-9999px', top: '0', zIndex: -100, width: '210mm', opacity: 1, pointerEvents: 'none' }}>
        <div id="contract-template" style={{ width: '210mm', minHeight: '297mm', padding: '12mm 16mm', fontFamily: 'Times New Roman, serif', lineHeight: '1.38', position: 'relative', backgroundColor: '#ffffff', color: '#000000', boxSizing: 'border-box' }}>
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <h1 style={{ fontSize: '18px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px', margin: 0 }}>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h1>
            <p style={{ fontWeight: 'bold', marginBottom: '12px', textDecoration: 'underline', textDecorationColor: '#000000', margin: 0, fontSize: '13px' }}>Độc lập - Tự do - Hạnh phúc</p>
            <h2 style={{ fontSize: '20px', fontWeight: 'bold', textTransform: 'uppercase', marginTop: '12px', marginBottom: '4px' }}>HỢP ĐỒNG HỢP TÁC CÀY THUÊ ESPORTS</h2>
            <p style={{ fontStyle: 'italic', fontSize: '12px', marginTop: '2px', margin: 0 }}>Số: {contractDate ? contractDate.getTime() : '...'}/HĐ-BOOSTER-LEORANK</p>
          </div>

          <div style={{ marginBottom: '10px', fontSize: '12.5px' }}>
            <p style={{ margin: 0 }}>Hôm nay, ngày {contractDate ? contractDate.getDate() : '...'} tháng {contractDate ? contractDate.getMonth() + 1 : '...'} năm {contractDate ? contractDate.getFullYear() : '...'}, tại hệ thống {adminSettings.platformName}, chúng tôi gồm:</p>
          </div>

          <div style={{ marginBottom: '10px', fontSize: '12.5px' }}>
            <h3 style={{ fontSize: '13.5px', fontWeight: 'bold', marginBottom: '3px', margin: 0 }}>BÊN A: {adminSettings.platformName.toUpperCase()} (Bên quản lý hệ thống)</h3>
            <p style={{ margin: 0 }}>Đại diện: Ban Quản Trị nền tảng trung gian bảo chứng LeoRank (Escrow System).</p>
          </div>

          <div style={{ marginBottom: '10px', fontSize: '12.5px' }}>
            <h3 style={{ fontSize: '13.5px', fontWeight: 'bold', marginBottom: '3px', margin: 0 }}>BÊN B: {fullName?.toUpperCase() || '...'} (Bên Booster)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 10px', marginTop: '2px' }}>
              <p style={{ margin: 0 }}>Tựa game chính: <b>{displayGameName}</b></p>
              <p style={{ margin: 0 }}>Số điện thoại: <b>{watch('phoneNumber')}</b></p>
              <p style={{ margin: 0 }}>Discord: <b>{watch('discordTag')}</b></p>
              <p style={{ margin: 0 }}>Facebook: {watch('facebookUrl')}</p>
              <p style={{ margin: 0, gridColumn: 'span 2' }}>Ngân hàng nhận thù lao: <b>{watch('bankName')} - {watch('bankAccountNumber')} ({watch('bankAccountName')})</b></p>
            </div>
          </div>

          <div style={{ marginBottom: '10px', fontSize: '12.5px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '3px', margin: 0 }}>ĐIỀU 1: NỘI DUNG HỢP TÁC &amp; BẢO CHỨNG ESCROW</h3>
            <p style={{ textAlign: 'justify', margin: 0 }}>Bên B đồng ý trở thành đối tác cung cấp dịch vụ cày thuê (Boosting) trên nền tảng của Bên A. Bên B cam kết tuân thủ mọi quy chuẩn về bảo mật tài khoản khách hàng, bảo chứng tài chính Escrow, chất lượng thi đấu và tác phong văn minh.</p>
          </div>

          <div style={{ marginBottom: '12px', fontSize: '12px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '3px', margin: 0 }}>ĐIỀU 2: CÁC CAM KẾT NGHỀ NGHIỆP</h3>
            <ul style={{ listStyleType: 'disc', paddingLeft: '20px', margin: 0 }}>
              {COMMITMENTS.map((c) => (
                <li key={c.id} style={{ textAlign: 'justify', marginBottom: '3px' }}>
                  <b>{c.title}:</b> {c.desc}
                </li>
              ))}
            </ul>
          </div>

          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ textAlign: 'center', width: '48%' }}>
              <p style={{ fontWeight: 'bold', textTransform: 'uppercase', margin: 0, fontSize: '13px' }}>ĐẠI DIỆN BÊN A</p>
              <p style={{ fontStyle: 'italic', fontSize: '11.5px', margin: 0 }}>(Đã ký điện tử bảo chứng)</p>
              <div style={{ marginTop: '12px', height: '55px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                <div style={{ border: '2px solid #16a34a', color: '#16a34a', padding: '3px 10px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  ✓ ĐÃ KÝ ĐIỆN TỬ
                </div>
                <div style={{ fontSize: '10px', color: '#666', marginTop: '3px' }}>LEORANK ESCROW SYSTEM</div>
              </div>
              <div style={{ marginTop: '6px', fontWeight: 'bold', fontSize: '13px' }}>LEORANK ADMIN</div>
              <div style={{ fontSize: '10.5px', color: '#666', fontStyle: 'italic' }}>
                (Xác thực hệ thống: {contractDate ? contractDate.toLocaleDateString('vi-VN') : ''})
              </div>
            </div>

            <div style={{ textAlign: 'center', width: '48%' }}>
              <p style={{ fontWeight: 'bold', textTransform: 'uppercase', margin: 0, fontSize: '13px' }}>ĐẠI DIỆN BÊN B</p>
              <p style={{ fontStyle: 'italic', fontSize: '11.5px', margin: 0 }}>(Ký tên xác nhận)</p>
              <div style={{ marginTop: '8px', height: '55px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  id="contract-b-signature-img" 
                  src={signatureDataUrl || ''} 
                  alt="Chữ ký Bên B" 
                  style={{ maxHeight: '55px', maxWidth: '180px', objectFit: 'contain' }} 
                />
              </div>
              <div style={{ marginTop: '6px', fontWeight: 'bold', fontSize: '13px', textTransform: 'uppercase' }}>{fullName || 'CHƯA ĐIỀN HỌ TÊN'}</div>
              <div style={{ fontSize: '10.5px', color: '#666', fontStyle: 'italic' }}>
                (Đã ký điện tử: {contractDate ? contractDate.toLocaleString('vi-VN') : ''})
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL XEM TRƯỚC HỢP ĐỒNG PDF (DẠNG CLIENT BLOB - 0 CLOUDINARY UPLOAD)     */}
      {/* ========================================================================= */}
      <Dialog open={!!previewPdfUrl} onOpenChange={(open) => {
        if (!open && previewPdfUrl) {
          window.URL.revokeObjectURL(previewPdfUrl);
          setPreviewPdfUrl(null);
        }
      }}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white sm:max-w-4xl h-[min(860px,calc(100dvh-2rem))] max-h-[calc(100dvh-2rem)] flex flex-col rounded-3xl p-4 sm:p-6 overflow-hidden">
          <DialogHeader className="shrink-0 border-b border-zinc-800 pb-3 pr-8 flex flex-row items-center justify-between">
            <div className="min-w-0">
              <DialogTitle className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <FileSignature className="w-5 h-5 text-amber-400 shrink-0" />
                <span className="truncate">Bản Khai Hợp Đồng Hợp Tác Booster (Dự Thảo)</span>
              </DialogTitle>
              <DialogDescription className="text-zinc-400 text-xs mt-0.5">
                Bản xem trước trực tiếp trên máy của bạn với đầy đủ chữ ký Bên B. File chưa lưu lên Cloudinary.
              </DialogDescription>
            </div>
          </DialogHeader>

          {/* PDF Viewer Frame */}
          <div className="flex-1 min-h-0 bg-zinc-950 rounded-2xl overflow-hidden border border-zinc-800 my-2">
            {previewPdfUrl && (
              <object
                data={previewPdfUrl}
                type="application/pdf"
                className="w-full h-full"
              >
                <iframe
                  src={previewPdfUrl}
                  className="w-full h-full border-0"
                  title="PDF Preview"
                />
              </object>
            )}
          </div>

          <DialogFooter className="shrink-0 mt-2 flex flex-col sm:flex-row sm:justify-between items-stretch sm:items-center gap-2.5 pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:pb-0">
            <span className="text-[11px] text-zinc-500 text-center sm:text-left">
              Chỉ khi hoàn tất Bước 3 và bấm &ldquo;Xác Nhận Nộp Đơn&rdquo;, hợp đồng mới được lưu chính thức.
            </span>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
              <Button
                type="button"
                onClick={handleDownloadDraftPdf}
                className="w-full sm:w-auto border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-bold rounded-xl whitespace-nowrap shrink-0"
              >
                <Download className="mr-1.5 h-4 w-4 shrink-0" /> Tải Bản Khai PDF (.pdf)
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (previewPdfUrl) window.URL.revokeObjectURL(previewPdfUrl);
                  setPreviewPdfUrl(null);
                  setStep(3);
                }}
                className="w-full sm:w-auto bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs rounded-xl whitespace-nowrap shrink-0"
              >
                Tiếp Tục Sang Bước 3 <ChevronRight className="ml-1.5 h-4 w-4 shrink-0" />
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bank Selection Modal */}
      <BankSelectModal
        isOpen={isBankOpen}
        onClose={() => setIsBankOpen(false)}
        banks={banks}
        selectedBankName={selectedBankName}
        onSelectBank={(bank) => {
          setValue('bankName', bank.shortName, { shouldValidate: true });
        }}
      />
    </div>
  );
}
