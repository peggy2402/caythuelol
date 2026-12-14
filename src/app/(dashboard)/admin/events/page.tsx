'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  Sparkles, Plus, Calendar, DollarSign, Trophy, Flame, 
  Edit, Trash2, Search, ShieldCheck,
  Mail, Send, Loader2, Users, Lock, RotateCcw, Bell, PowerOff
} from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';
import { apiFetch } from '@/lib/api';
import EventEditorModal, { EventBudgetBreakdown } from '@/components/admin/EventEditorModal';
import EventToggleConfirmModal from '@/components/admin/EventToggleConfirmModal';

interface EventItem {
  id: string;
  title: string;
  type: 'CASHBACK' | 'LEADERBOARD' | 'DISCOUNT' | 'GIFTCODE';
  status: 'ACTIVE' | 'UPCOMING' | 'ENDED';
  budgetTotal: number;
  budgetSpent: number;
  budgetBreakdown?: EventBudgetBreakdown;
  startDate: string;
  endDate: string;
  bannerUrl: string;
  description: string;
  rules?: string;
  isFeatured?: boolean;
  maxSlots?: number;
  joinedCount?: number;
  slotsRemaining?: number | null;
  isSlotsFull?: boolean;
  budgetRemaining?: number;
  isBudgetExhausted?: boolean;
}

const INITIAL_EVENTS: EventItem[] = [
  {
    id: 'top-challenger',
    title: 'Đua Top Thách Đấu - Nhận Thưởng Tiền Mặt',
    type: 'LEADERBOARD',
    status: 'ACTIVE',
    budgetTotal: 10000000,
    budgetSpent: 0,
    startDate: '2026-11-20',
    endDate: '2026-12-31',
    bannerUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=60',
    description: 'Sự kiện vinh danh top 10 Booster có số đơn hoàn thành cao nhất và khách hàng có thứ hạng cao nhất trong tháng.',
    rules: 'Top 1 nhận 5.000.000đ, Top 2 nhận 3.000.000đ, Top 3-5 nhận 1.000.000đ.',
    isFeatured: true,
  },
  {
    id: 'aic-golden-hour',
    title: 'Giờ Vàng Cày Thuê - Giảm 15% Toàn Sàn',
    type: 'DISCOUNT',
    status: 'ACTIVE',
    budgetTotal: 8000000,
    budgetSpent: 0,
    startDate: '2026-11-25',
    endDate: '2026-12-30',
    bannerUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=60',
    description: 'Khung giờ vàng 19:00 - 23:00 mỗi tối, toàn bộ đơn hàng được trợ giá 15% trích trực tiếp từ Quỹ Admin.',
    rules: 'Áp dụng cho tất cả tựa game LMHT, Valorant, Liên Quân, TFT.',
    isFeatured: false,
  },
  {
    id: 'newbie-gift',
    title: 'Quà Tân Thủ - Tặng 50.000đ Cho Đơn Đầu Tiên',
    type: 'GIFTCODE',
    status: 'ACTIVE',
    budgetTotal: 5000000,
    budgetSpent: 0,
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    bannerUrl: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=800&auto=format&fit=crop&q=60',
    description: 'Khách hàng mới đăng ký tài khoản và hoàn tất nạp ví đầu tiên được tặng ngay voucher 50.000đ.',
    rules: 'Mỗi tài khoản chỉ nhận 1 lần.',
    isFeatured: false,
  },
  {
    id: 'cashback-deposit',
    title: 'Siêu Hoàn Tiền 10% Nạp Ví Qua Chuyển Khoản',
    type: 'CASHBACK',
    status: 'ACTIVE',
    budgetTotal: 12000000,
    budgetSpent: 0,
    startDate: '2026-12-10',
    endDate: '2026-12-31',
    bannerUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=60',
    description: 'Chương trình tri ân cuối năm: Khách nạp ví từ 500.000đ được hoàn trực tiếp 10% vào ví LeoRank.',
    rules: 'Tối đa hoàn 200.000đ/giao dịch.',
    isFeatured: false,
  },
];

export default function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [, setLoading] = useState(true);
  const [filterType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  
  // Modal states
  const [mounted, setMounted] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [toggleModalEvent, setToggleModalEvent] = useState<EventItem | null>(null);
  const [notifyOnToggle, setNotifyOnToggle] = useState(true);
  const [isTogglingEvent, setIsTogglingEvent] = useState(false);
  const [deleteModalEvent, setDeleteModalEvent] = useState<EventItem | null>(null);
  const [isDeletingEvent, setIsDeletingEvent] = useState(false);
  const [broadcastModalEvent, setBroadcastModalEvent] = useState<EventItem | null>(null);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [autoBroadcastOnSave, setAutoBroadcastOnSave] = useState(false);
  const toggleLockRef = useRef(false);
  const broadcastLockRef = useRef(false);
  const [formData, setFormData] = useState<Partial<EventItem>>({
    title: '',
    type: 'DISCOUNT',
    status: 'ACTIVE',
    budgetTotal: 5000000,
    budgetSpent: 0,
    maxSlots: 0,
    startDate: '',
    endDate: '',
    bannerUrl: '',
    description: '',
    rules: '',
  });

  // Tải danh sách sự kiện từ Database MongoDB
  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res: any = await apiFetch('/api/admin/events');
      if (res && res.data && Array.isArray(res.data)) {
        setEvents(res.data);
      }
    } catch {
      // Nếu API lỗi, fallback sang INITIAL_EVENTS
      setEvents(INITIAL_EVENTS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    fetchEvents();
  }, []);

  // ESC đóng modal broadcast / xóa khi không đang thực thi API
  useEffect(() => {
    if (!broadcastModalEvent && !deleteModalEvent) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (broadcastModalEvent && !isBroadcasting) setBroadcastModalEvent(null);
        if (deleteModalEvent && !isDeletingEvent) setDeleteModalEvent(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [broadcastModalEvent, isBroadcasting, deleteModalEvent, isDeletingEvent]);

  // Hàm lưu danh mục sự kiện vào Database MongoDB (và đồng bộ lại số liệu sổ cái tự động từ Server)
  const saveEventsToDb = async (updatedList: EventItem[]) => {
    try {
      const res: any = await apiFetch('/api/admin/events', {
        method: 'POST',
        body: JSON.stringify({ events: updatedList }),
      });
      if (res && Array.isArray(res.data)) {
        setEvents(res.data);
      }
      // Phát event để trang chủ hoặc các tab khác cập nhật tức thì
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('events-catalog-updated'));
      }
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi lưu sự kiện vào Database');
    }
  };

  // Calculate stats
  const totalAllocated = events.reduce((s, e) => s + e.budgetTotal, 0);
  const totalSpent = events.reduce((s, e) => s + e.budgetSpent, 0);
  const totalRemaining = Math.max(0, totalAllocated - totalSpent);
  const activeCount = events.filter(e => e.status === 'ACTIVE').length;
  const totalParticipants = events.reduce((s, e) => s + (e.joinedCount || 0), 0);

  const filteredEvents = events.filter(e => {
    if (filterStatus !== 'ALL' && e.status !== filterStatus) return false;
    if (filterType !== 'ALL' && e.type !== filterType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!e.title.toLowerCase().includes(q) && !e.description.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const handleOpenAdd = () => {
    setEditingEvent(null);
    setAutoBroadcastOnSave(false);
    setFormData({
      title: '',
      type: 'DISCOUNT',
      status: 'ACTIVE',
      budgetTotal: 5000000,
      budgetSpent: 0,
      maxSlots: 0,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      bannerUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=60',
      description: '',
      rules: '',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (evt: EventItem) => {
    setEditingEvent(evt);
    setAutoBroadcastOnSave(false);
    setFormData({
      ...evt,
      budgetTotal: Math.max(0, Number(evt.budgetTotal) || 0),
      budgetSpent: Math.max(0, Number(evt.budgetSpent) || 0),
      maxSlots: Math.max(0, Math.floor(Number(evt.maxSlots) || 0)),
      rules: evt.rules || '',
    });
    setShowModal(true);
  };

  const handleOpenToggleModal = (evt: EventItem) => {
    setToggleModalEvent(evt);
    setNotifyOnToggle(true);
  };

  const handleConfirmToggleStatus = async () => {
    if (!toggleModalEvent || toggleLockRef.current) return;
    toggleLockRef.current = true;
    const nextStatus: EventItem['status'] =
      toggleModalEvent.status === 'ACTIVE' ? 'ENDED' : 'ACTIVE';

    setIsTogglingEvent(true);
    try {
      const res: any = await apiFetch(
        `/api/admin/events/${encodeURIComponent(toggleModalEvent.id)}/toggle`,
        {
          method: 'POST',
          body: JSON.stringify({
            status: nextStatus,
            notifyUsers: notifyOnToggle,
          }),
        },
      );
      if (res && Array.isArray(res.data)) {
        setEvents(res.data);
      } else {
        setEvents((prev) =>
          prev.map((e) => (e.id === toggleModalEvent.id ? { ...e, status: nextStatus } : e)),
        );
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('events-catalog-updated'));
      }
      toast.success(
        res?.message ||
          (nextStatus === 'ACTIVE'
            ? 'Đã bật sự kiện và phát động thông báo thành công!'
            : 'Đã tắt sự kiện và phát động thông báo thành công!'),
      );
      setToggleModalEvent(null);
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi bật/tắt sự kiện');
    } finally {
      toggleLockRef.current = false;
      setIsTogglingEvent(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteModalEvent) return;
    setIsDeletingEvent(true);
    try {
      const updated = events.filter((e) => e.id !== deleteModalEvent.id);
      setEvents(updated);
      await saveEventsToDb(updated);
      toast.success(`Đã xóa sự kiện "${deleteModalEvent.title}" khỏi Database!`);
      setDeleteModalEvent(null);
    } finally {
      setIsDeletingEvent(false);
    }
  };

  const handleBroadcast = async (evt: EventItem) => {
    if (broadcastLockRef.current) return;
    broadcastLockRef.current = true;
    setIsBroadcasting(true);
    try {
      const isPaused = evt.status === 'ENDED';
      const res: any = await apiFetch('/api/admin/events/broadcast', {
        method: 'POST',
        body: JSON.stringify({
          eventId: evt.id,
          title: evt.title,
          description: evt.description,
          rules: evt.rules,
          bannerUrl: evt.bannerUrl,
          eventStatus: evt.status,
          triggerAction: 'BROADCAST',
          ctaLink: `/#events?eventId=${encodeURIComponent(evt.id)}${isPaused ? '&status=ENDED' : ''}`,
        }),
      });
      toast.success(
        res?.message ||
          `Đã phát động gửi Email & Thông báo hệ thống LeoRank cho sự kiện "${evt.title}"!`,
      );
      setBroadcastModalEvent(null);
    } catch (err: any) {
      toast.error(err.message || 'Lỗi phát động gửi thông báo sự kiện');
    } finally {
      broadcastLockRef.current = false;
      setIsBroadcasting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title?.trim()) {
      toast.error("Vui lòng nhập tên sự kiện");
      return;
    }

    let updated: EventItem[];

    const normalizedBudgetTotal = Math.max(0, Math.round(Number(formData.budgetTotal) || 0));
    const normalizedMaxSlots = Math.max(0, Math.floor(Number(formData.maxSlots) || 0));
    // budgetSpent luôn được tính tự động từ sổ cái backend (không cho client sửa tay)
    const authoritativeBudgetSpent = editingEvent
      ? Math.max(0, Math.round(Number(editingEvent.budgetSpent) || 0))
      : 0;

    if (editingEvent) {
      const savedEvt: EventItem = {
        ...editingEvent,
        ...formData,
        budgetTotal: normalizedBudgetTotal,
        budgetSpent: authoritativeBudgetSpent,
        budgetBreakdown: editingEvent.budgetBreakdown,
        maxSlots: normalizedMaxSlots,
        isBudgetExhausted:
          normalizedBudgetTotal > 0 && authoritativeBudgetSpent >= normalizedBudgetTotal,
        budgetRemaining:
          normalizedBudgetTotal > 0
            ? Math.max(0, normalizedBudgetTotal - authoritativeBudgetSpent)
            : 0,
        isSlotsFull: normalizedMaxSlots > 0 && (editingEvent.joinedCount || 0) >= normalizedMaxSlots,
        slotsRemaining:
          normalizedMaxSlots > 0
            ? Math.max(0, normalizedMaxSlots - (editingEvent.joinedCount || 0))
            : null,
      };
      updated = events.map(e => e.id === editingEvent.id ? savedEvt : e);
      setEvents(updated);
      toast.success("Cập nhật sự kiện thành công!");
      await saveEventsToDb(updated);
    } else {
      const newEvt: EventItem = {
        id: `evt-${Date.now().toString().slice(-4)}`,
        title: formData.title || '',
        type: formData.type || 'DISCOUNT',
        status: formData.status || 'ACTIVE',
        budgetTotal: normalizedBudgetTotal,
        budgetSpent: 0,
        maxSlots: normalizedMaxSlots,
        joinedCount: 0,
        slotsRemaining: normalizedMaxSlots > 0 ? normalizedMaxSlots : null,
        isSlotsFull: false,
        budgetRemaining: normalizedBudgetTotal,
        isBudgetExhausted: false,
        startDate: formData.startDate || '',
        endDate: formData.endDate || '',
        bannerUrl: formData.bannerUrl || 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=60',
        description: formData.description || '',
        rules: formData.rules || '',
      };
      updated = [newEvt, ...events];
      setEvents(updated);
      toast.success("Thêm sự kiện mới thành công!");
      await saveEventsToDb(updated);
    }
    setShowModal(false);

    if (autoBroadcastOnSave) {
      const targetEvt = editingEvent ? ({ ...editingEvent, ...formData } as EventItem) : updated[0];
      handleBroadcast(targetEvt);
    }
  };

  const getTypeText = (type: string) => {
    switch (type) {
      case 'CASHBACK': return { label: 'Hoàn Tiền Ví', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' };
      case 'LEADERBOARD': return { label: 'Đua Top BXH', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' };
      case 'DISCOUNT': return { label: 'Giảm Giá Đơn', color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30' };
      case 'GIFTCODE': return { label: 'Voucher & Quà', color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' };
      default: return { label: type, color: 'text-zinc-400 bg-zinc-800 border-zinc-700' };
    }
  };

  return (
    <div className="p-3.5 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <Sparkles className="text-amber-400 w-5 h-5 sm:w-6 sm:h-6" /> Quản Lý Sự Kiện & Ngân Sách Admin
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Điều phối các chương trình khuyến mãi, sự kiện kích cầu và ngân sách ưu đãi do Admin chi trả.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-black text-xs transition-all shadow-lg shadow-amber-500/20"
        >
          <Plus size={16} /> Tạo Sự Kiện Mới
        </button>
      </div>

      {/* 4 Metric Cards for Admin Budget */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 shadow-sm">
          <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-blue-400" /> Ngân Sách Phân Bổ
          </div>
          <div className="text-lg sm:text-2xl font-black text-white mt-1">
            {totalAllocated.toLocaleString('vi-VN')} đ
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">Tổng ngân sách Admin cấp</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 shadow-sm">
          <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-rose-400" /> Đã Chi Thực Tế (Sổ Cái)
          </div>
          <div className="text-lg sm:text-2xl font-black text-rose-400 mt-1 tabular-nums">
            {totalSpent.toLocaleString('vi-VN')} đ
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">
            Tự động từ đơn &amp; ví • Giải ngân {((totalSpent / (totalAllocated || 1)) * 100).toFixed(1)}%
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/70 border border-emerald-500/30 bg-emerald-950/20 shadow-sm">
          <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Ngân Sách Còn Khả Dụng
          </div>
          <div className="text-lg sm:text-2xl font-black text-emerald-400 mt-1">
            {totalRemaining.toLocaleString('vi-VN')} đ
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">Sẵn sàng tài trợ sự kiện</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 shadow-sm">
          <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-400" /> Đang Hoạt Động
          </div>
          <div className="text-lg sm:text-2xl font-black text-amber-400 mt-1">
            {activeCount} <span className="text-xs text-zinc-500 font-normal">/ {events.length} sự kiện</span>
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">
            Tổng {totalParticipants.toLocaleString('vi-VN')} lượt người tham gia
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-zinc-900/60 p-3 rounded-2xl border border-zinc-800">
        <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
          {['ALL', 'ACTIVE', 'UPCOMING', 'ENDED'].map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                filterStatus === st 
                  ? 'bg-amber-500/20 border border-amber-500 text-amber-300' 
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              {st === 'ALL' ? 'Tất cả' : st === 'ACTIVE' ? 'Đang diễn ra' : st === 'UPCOMING' ? 'Sắp tới' : 'Đã kết thúc'}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm kiếm sự kiện..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredEvents.map((evt) => {
          const typeMeta = getTypeText(evt.type);
          const percentSpent = Math.min(100, Math.round((evt.budgetSpent / (evt.budgetTotal || 1)) * 100));

          return (
            <div key={evt.id} className="bg-zinc-900/70 border border-zinc-800 rounded-2xl overflow-hidden hover:border-zinc-700 transition-all flex flex-col justify-between">
              <div>
                {/* Banner Thumbnail */}
                <div className="relative h-40 w-full bg-zinc-950 overflow-hidden">
                  <Image src={evt.bannerUrl} alt={evt.title} fill className="object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
                  
                  <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center gap-1.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${typeMeta.color}`}>
                      {typeMeta.label}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      evt.status === 'ACTIVE' ? 'bg-emerald-500 text-black' : evt.status === 'UPCOMING' ? 'bg-blue-500 text-white' : 'bg-zinc-700 text-zinc-300'
                    }`}>
                      {evt.status === 'ACTIVE' ? 'Đang chạy' : evt.status === 'UPCOMING' ? 'Sắp mở' : 'Đã kết thúc'}
                    </span>
                    {evt.budgetTotal > 0 && evt.budgetSpent >= evt.budgetTotal && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500/90 text-white">
                        Hết ngân sách
                      </span>
                    )}
                    {Boolean(evt.maxSlots && evt.maxSlots > 0 && (evt.joinedCount || 0) >= evt.maxSlots) && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500/95 text-black">
                        Hết slot
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-3 left-4 right-4">
                    <h3 className="text-base sm:text-lg font-black text-white leading-tight drop-shadow-md">
                      {evt.title}
                    </h3>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 sm:p-5 space-y-3.5">
                  <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                    {evt.description}
                  </p>

                  {/* Budget Progress Bar (Auto Ledger) */}
                  <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800/80 space-y-2">
                    <div className="flex justify-between items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 text-zinc-400">
                        <Lock size={11} className="text-amber-400 shrink-0" />
                        <span>Đã chi sổ cái:</span>
                      </span>
                      <span className="font-mono font-bold text-white whitespace-nowrap shrink-0 tabular-nums">
                        {evt.budgetSpent.toLocaleString('vi-VN')} đ /{' '}
                        <b className="text-amber-400">
                          {evt.budgetTotal > 0 ? `${evt.budgetTotal.toLocaleString('vi-VN')} đ` : 'Không giới hạn'}
                        </b>
                      </span>
                    </div>
                    <div className="w-full bg-zinc-800 rounded-full h-2 overflow-hidden">
                      <div 
                        className={`h-full transition-all rounded-full ${percentSpent > 85 ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                        style={{ width: `${evt.budgetTotal > 0 ? percentSpent : 0}%` }} 
                      />
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-zinc-500">
                      <span>
                        {evt.budgetTotal > 0 ? `Đã giải ngân ${percentSpent}%` : 'Ngân sách mở'}
                        {evt.budgetBreakdown && evt.budgetBreakdown.disbursementCount > 0
                          ? ` • ${evt.budgetBreakdown.disbursementCount} lượt`
                          : ''}
                      </span>
                      <span className="tabular-nums">
                        {evt.budgetTotal > 0
                          ? `Còn lại: ${Math.max(0, evt.budgetTotal - evt.budgetSpent).toLocaleString('vi-VN')} đ`
                          : 'Không giới hạn'}
                      </span>
                    </div>

                    {evt.budgetBreakdown && (
                      <div className="pt-2 border-t border-zinc-800/70 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-zinc-400 font-mono">
                        <span>
                          Đơn hàng:{' '}
                          <strong className="text-cyan-300 tabular-nums">
                            {evt.budgetBreakdown.orderDiscountSpent.toLocaleString('vi-VN')}đ
                          </strong>
                        </span>
                        <span>
                          Voucher:{' '}
                          <strong className="text-purple-300 tabular-nums">
                            {evt.budgetBreakdown.voucherSpent.toLocaleString('vi-VN')}đ
                          </strong>
                        </span>
                        <span>
                          Hoàn/Thưởng:{' '}
                          <strong className="text-emerald-300 tabular-nums">
                            {evt.budgetBreakdown.cashRewardSpent.toLocaleString('vi-VN')}đ
                          </strong>
                        </span>
                        {evt.budgetBreakdown.reclaimedFromCancelled > 0 && (
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <RotateCcw size={10} className="shrink-0" />
                            <span>
                              Hoàn đơn hủy: +{evt.budgetBreakdown.reclaimedFromCancelled.toLocaleString('vi-VN')}đ
                            </span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Dates & Real Participants / Slot Limit */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
                    <span className="flex items-center gap-1 font-mono">
                      <Calendar size={13} className="shrink-0" /> {evt.startDate} → {evt.endDate}
                    </span>
                    {evt.maxSlots && evt.maxSlots > 0 ? (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 ${
                          (evt.joinedCount || 0) >= evt.maxSlots
                            ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                            : 'bg-cyan-500/10 border-cyan-500/25 text-cyan-300'
                        }`}
                      >
                        <Users size={12} className="shrink-0" />
                        <span>
                          {(evt.joinedCount || 0).toLocaleString('vi-VN')} / {evt.maxSlots.toLocaleString('vi-VN')} slot
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-[11px] font-bold whitespace-nowrap shrink-0">
                        <Users size={12} className="shrink-0" />
                        <span>{(evt.joinedCount || 0).toLocaleString('vi-VN')} đã tham gia • Không giới hạn</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-3.5 bg-zinc-950/80 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
                {/* Công tắc Bật / Tắt sự kiện (tự động mở modal kèm tùy chọn phát động Email & Thông báo LeoRank) */}
                <button
                  type="button"
                  onClick={() => handleOpenToggleModal(evt)}
                  title={
                    evt.status === 'ACTIVE'
                      ? 'Tắt sự kiện (có thể phát động gửi Email & Thông báo LeoRank)'
                      : 'Bật sự kiện (có thể phát động gửi Email & Thông báo LeoRank)'
                  }
                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer touch-manipulation ${
                    evt.status === 'ACTIVE'
                      ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/20'
                      : 'bg-zinc-900 border-zinc-700/80 text-zinc-400 hover:text-white hover:border-zinc-600'
                  }`}
                >
                  <span
                    className={`relative inline-flex h-4.5 w-8 items-center rounded-full transition-colors shrink-0 ${
                      evt.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                        evt.status === 'ACTIVE' ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                  <span className="whitespace-nowrap">
                    {evt.status === 'ACTIVE' ? 'Đang Bật' : 'Đang Tắt'}
                  </span>
                </button>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setBroadcastModalEvent(evt)}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/80 text-cyan-300 hover:text-white border border-cyan-700/60 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer touch-manipulation"
                    title="Phát động gửi Email & Thông báo hệ thống LeoRank (hoạt động kể cả khi sự kiện đang Tắt)"
                  >
                    <Send size={13} className="shrink-0" />
                    <span className="hidden sm:inline">Phát Động Gửi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(evt)}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 transition-colors cursor-pointer touch-manipulation"
                    title="Chỉnh sửa"
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteModalEvent(evt)}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 border border-zinc-800 transition-colors cursor-pointer touch-manipulation"
                    title="Xóa sự kiện"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE / EDIT MODAL (Modern UI + Slim Dark Scrollbar + Portal) */}
      <EventEditorModal
        open={showModal}
        isEditing={Boolean(editingEvent)}
        formData={formData}
        onChange={setFormData}
        autoBroadcastOnSave={autoBroadcastOnSave}
        onToggleBroadcast={setAutoBroadcastOnSave}
        onClose={() => setShowModal(false)}
        onSubmit={handleSave}
      />

      {/* TOGGLE ON/OFF + DUAL-CHANNEL BROADCAST MODAL */}
      <EventToggleConfirmModal
        event={toggleModalEvent}
        notifyUsers={notifyOnToggle}
        onToggleNotify={setNotifyOnToggle}
        isSubmitting={isTogglingEvent}
        onClose={() => setToggleModalEvent(null)}
        onConfirm={handleConfirmToggleStatus}
      />

      {/* CONFIRM BROADCAST EMAIL & LEORANK NOTIFICATION MODAL (Portal) */}
      {mounted &&
        broadcastModalEvent &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !isBroadcasting) {
                setBroadcastModalEvent(null);
              }
            }}
            className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in"
          >
            <div className="bg-[#0f1420] border border-cyan-500/40 rounded-3xl w-full max-w-lg max-h-[90dvh] overflow-y-auto sidebar-scrollbar shadow-[0_0_50px_rgba(6,182,212,0.25)] p-5 sm:p-7 space-y-4 relative">
              <div className="w-12 h-12 rounded-2xl bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400 mx-auto shadow-lg shadow-cyan-500/20">
                <Send className="w-6 h-6" />
              </div>

              <div className="text-center">
                <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight">
                  Phát Động Gửi Email &amp; Thông Báo LeoRank?
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
                  Hệ thống sẽ đồng thời gửi <strong className="text-cyan-300">Email</strong> và{' '}
                  <strong className="text-amber-300">Thông báo trong hệ thống LeoRank</strong> về sự kiện{' '}
                  <strong className="text-white">&ldquo;{broadcastModalEvent.title}&rdquo;</strong> tới toàn bộ người dùng.
                </p>
              </div>

              {broadcastModalEvent.status === 'ENDED' && (
                <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/35 text-xs text-amber-200 flex items-start gap-2">
                  <PowerOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Sự kiện này hiện đang <strong>Tắt (Tạm dừng)</strong> trên trang chủ, nhưng vẫn cho phép phát động gửi thông báo tới Email và hệ thống LeoRank.
                  </span>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-zinc-800 text-xs text-zinc-300 space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500 shrink-0">Sự kiện:</span>
                  <span className="font-bold text-white text-right truncate max-w-[260px]">
                    {broadcastModalEvent.title}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500 shrink-0">Trạng thái:</span>
                  <span
                    className={`font-bold ${
                      broadcastModalEvent.status === 'ACTIVE'
                        ? 'text-emerald-400'
                        : broadcastModalEvent.status === 'UPCOMING'
                          ? 'text-blue-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {broadcastModalEvent.status === 'ACTIVE'
                      ? 'Đang Bật'
                      : broadcastModalEvent.status === 'UPCOMING'
                        ? 'Sắp mở'
                        : 'Đang Tắt (Tạm dừng)'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500 shrink-0">Kênh phát động:</span>
                  <span className="inline-flex items-center gap-2 font-semibold text-cyan-300">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3 h-3" /> Email
                    </span>
                    <span className="text-zinc-600">+</span>
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Bell className="w-3 h-3" /> Hệ thống LeoRank
                    </span>
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500 shrink-0">Thời gian sự kiện:</span>
                  <span className="font-semibold text-amber-300">
                    {broadcastModalEvent.startDate} → {broadcastModalEvent.endDate}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  disabled={isBroadcasting}
                  onClick={() => setBroadcastModalEvent(null)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  disabled={isBroadcasting}
                  onClick={() => handleBroadcast(broadcastModalEvent)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-black text-xs shadow-lg shadow-cyan-500/25 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isBroadcasting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang phát động...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Xác Nhận Phát Động</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* CONFIRM DELETE EVENT MODAL (Portal — Không xóa nhầm 1 chạm) */}
      {mounted &&
        deleteModalEvent &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !isDeletingEvent) {
                setDeleteModalEvent(null);
              }
            }}
            className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md"
          >
            <div className="bg-[#0d111a] border border-rose-500/40 rounded-2xl sm:rounded-3xl w-full max-w-md shadow-[0_24px_75px_rgba(244,63,94,0.2)] p-5 sm:p-6 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400 mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-white">
                  Xác Nhận Xóa Sự Kiện?
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Bạn có chắc muốn gỡ bỏ sự kiện{' '}
                  <strong className="text-rose-300">&ldquo;{deleteModalEvent.title}&rdquo;</strong> khỏi cấu hình hệ thống? Lịch sử sổ cái đơn hàng và giao dịch cũ vẫn được giữ nguyên trong Database.
                </p>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  disabled={isDeletingEvent}
                  onClick={() => setDeleteModalEvent(null)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={isDeletingEvent}
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-lg shadow-rose-500/25 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isDeletingEvent ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xóa...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xác Nhận Xóa</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}