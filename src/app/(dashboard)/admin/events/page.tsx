'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Plus, Calendar, DollarSign, Trophy, Percent, Gift, Flame, 
  CheckCircle2, Clock, X, Edit, Trash2, ExternalLink, AlertCircle, 
  Search, Filter, ChevronRight, ArrowUpRight, BarChart3, ShieldCheck,
  Mail, Send, Loader2, Users
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import Image from 'next/image';
import { apiFetch } from '@/lib/api';

interface EventItem {
  id: string;
  title: string;
  type: 'CASHBACK' | 'LEADERBOARD' | 'DISCOUNT' | 'GIFTCODE';
  status: 'ACTIVE' | 'UPCOMING' | 'ENDED';
  budgetTotal: number;
  budgetSpent: number;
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
    id: 'evt-001',
    title: 'Đua Top Thách Đấu - Nhận Thưởng Tiền Mặt',
    type: 'LEADERBOARD',
    status: 'ACTIVE',
    budgetTotal: 10000000,
    budgetSpent: 4500000,
    startDate: '2026-11-20',
    endDate: '2026-12-20',
    bannerUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=60',
    description: 'Sự kiện vinh danh top 10 Booster có số đơn hoàn thành cao nhất và khách hàng có thứ hạng cao nhất trong tháng.',
    rules: 'Top 1 nhận 5.000.000đ, Top 2 nhận 3.000.000đ, Top 3-5 nhận 1.000.000đ.',
    isFeatured: true,
  },
  {
    id: 'evt-002',
    title: 'Giờ Vàng Cày Thuê - Giảm 15% Toàn Sàn',
    type: 'DISCOUNT',
    status: 'ACTIVE',
    budgetTotal: 8000000,
    budgetSpent: 6200000,
    startDate: '2026-11-25',
    endDate: '2026-12-05',
    bannerUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=60',
    description: 'Khung giờ vàng 19:00 - 23:00 mỗi tối, toàn bộ đơn hàng được trợ giá 15% trích trực tiếp từ Quỹ Admin.',
    rules: 'Áp dụng cho tất cả tựa game LMHT, Valorant, Liên Quân, TFT.',
    isFeatured: false,
  },
  {
    id: 'evt-003',
    title: 'Quà Tân Thủ - Tặng 50.000đ Cho Đơn Đầu Tiên',
    type: 'GIFTCODE',
    status: 'ACTIVE',
    budgetTotal: 5000000,
    budgetSpent: 2150000,
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    bannerUrl: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=800&auto=format&fit=crop&q=60',
    description: 'Khách hàng mới đăng ký tài khoản và hoàn tất nạp ví đầu tiên được tặng ngay voucher 50.000đ.',
    rules: 'Mỗi tài khoản chỉ nhận 1 lần.',
    isFeatured: false,
  },
  {
    id: 'evt-004',
    title: 'Siêu Hoàn Tiền 10% Nạp Ví Qua Chuyển Khoản',
    type: 'CASHBACK',
    status: 'UPCOMING',
    budgetTotal: 12000000,
    budgetSpent: 0,
    startDate: '2026-12-10',
    endDate: '2026-12-25',
    bannerUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=60',
    description: 'Chương trình tri ân cuối năm: Khách nạp ví từ 500.000đ được hoàn trực tiếp 10% vào ví LeoRank.',
    rules: 'Tối đa hoàn 200.000đ/giao dịch.',
    isFeatured: false,
  },
];

export default function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [broadcastModalEvent, setBroadcastModalEvent] = useState<EventItem | null>(null);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [autoBroadcastOnSave, setAutoBroadcastOnSave] = useState(false);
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
    fetchEvents();
  }, []);

  // Hàm lưu danh mục sự kiện vào Database MongoDB
  const saveEventsToDb = async (updatedList: EventItem[]) => {
    try {
      await apiFetch('/api/admin/events', {
        method: 'POST',
        body: JSON.stringify({ events: updatedList }),
      });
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

  const handleToggleStatus = (id: string) => {
    const updated = events.map((e) =>
      e.id === id ? ({ ...e, status: e.status === 'ACTIVE' ? 'ENDED' : 'ACTIVE' } as EventItem) : e
    );
    setEvents(updated);
    saveEventsToDb(updated);
    toast.success('Đã cập nhật trạng thái sự kiện và lưu vào Database!');
  };

  const handleDelete = (id: string) => {
    const updated = events.filter((e) => e.id !== id);
    setEvents(updated);
    saveEventsToDb(updated);
    toast.success('Đã xóa sự kiện khỏi Database!');
  };

  const handleBroadcast = async (evt: EventItem) => {
    setIsBroadcasting(true);
    try {
      const res: any = await apiFetch('/api/admin/events/broadcast', {
        method: 'POST',
        body: JSON.stringify({
          eventId: evt.id,
          title: evt.title,
          description: evt.description,
          rules: evt.rules,
          bannerUrl: evt.bannerUrl,
          ctaLink: `/#events?eventId=${encodeURIComponent(evt.id)}`,
        }),
      });
      toast.success(res?.message || `Đã gửi email thông báo sự kiện tới toàn bộ khách hàng!`);
      setBroadcastModalEvent(null);
    } catch (err: any) {
      toast.error(err.message || 'Lỗi gửi broadcast email');
    } finally {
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
    const normalizedBudgetSpent = Math.max(0, Math.round(Number(formData.budgetSpent) || 0));
    const normalizedMaxSlots = Math.max(0, Math.floor(Number(formData.maxSlots) || 0));

    if (editingEvent) {
      const savedEvt: EventItem = {
        ...editingEvent,
        ...formData,
        budgetTotal: normalizedBudgetTotal,
        budgetSpent: normalizedBudgetSpent,
        maxSlots: normalizedMaxSlots,
        isBudgetExhausted: normalizedBudgetTotal > 0 && normalizedBudgetSpent >= normalizedBudgetTotal,
        budgetRemaining: Math.max(0, normalizedBudgetTotal - normalizedBudgetSpent),
        isSlotsFull: normalizedMaxSlots > 0 && (editingEvent.joinedCount || 0) >= normalizedMaxSlots,
        slotsRemaining:
          normalizedMaxSlots > 0
            ? Math.max(0, normalizedMaxSlots - (editingEvent.joinedCount || 0))
            : null,
      };
      updated = events.map(e => e.id === editingEvent.id ? savedEvt : e);
      setEvents(updated);
      toast.success("Cập nhật sự kiện thành công!");
      saveEventsToDb(updated);
    } else {
      const newEvt: EventItem = {
        id: `evt-${Date.now().toString().slice(-4)}`,
        title: formData.title || '',
        type: formData.type || 'DISCOUNT',
        status: formData.status || 'ACTIVE',
        budgetTotal: normalizedBudgetTotal,
        budgetSpent: normalizedBudgetSpent,
        maxSlots: normalizedMaxSlots,
        joinedCount: 0,
        slotsRemaining: normalizedMaxSlots > 0 ? normalizedMaxSlots : null,
        isSlotsFull: false,
        budgetRemaining: Math.max(0, normalizedBudgetTotal - normalizedBudgetSpent),
        isBudgetExhausted: normalizedBudgetTotal > 0 && normalizedBudgetSpent >= normalizedBudgetTotal,
        startDate: formData.startDate || '',
        endDate: formData.endDate || '',
        bannerUrl: formData.bannerUrl || 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=60',
        description: formData.description || '',
        rules: formData.rules || '',
      };
      updated = [newEvt, ...events];
      setEvents(updated);
      toast.success("Thêm sự kiện mới thành công!");
      saveEventsToDb(updated);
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
            <Flame className="w-3.5 h-3.5 text-rose-400" /> Đã Chi Trả / Thưởng
          </div>
          <div className="text-lg sm:text-2xl font-black text-rose-400 mt-1">
            {totalSpent.toLocaleString('vi-VN')} đ
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">Tỉ lệ giải ngân: {((totalSpent / (totalAllocated || 1)) * 100).toFixed(1)}%</div>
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
                    {evt.maxSlots && evt.maxSlots > 0 && (evt.joinedCount || 0) >= evt.maxSlots && (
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

                  {/* Budget Progress Bar */}
                  <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800/80 space-y-1.5">
                    <div className="flex justify-between items-center gap-2 text-xs">
                      <span className="text-zinc-500">Ngân sách trích chi:</span>
                      <span className="font-mono font-bold text-white whitespace-nowrap shrink-0">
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
                      <span>{evt.budgetTotal > 0 ? `Đã tiêu hao ${percentSpent}%` : 'Ngân sách mở'}</span>
                      <span>
                        {evt.budgetTotal > 0
                          ? `Còn lại: ${Math.max(0, evt.budgetTotal - evt.budgetSpent).toLocaleString('vi-VN')} đ`
                          : 'Không giới hạn'}
                      </span>
                    </div>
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
              <div className="p-3.5 bg-zinc-950/80 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleToggleStatus(evt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    evt.status === 'ACTIVE' ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300' : 'bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30'
                  }`}
                >
                  {evt.status === 'ACTIVE' ? 'Tạm dừng sự kiện' : 'Kích hoạt lại'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setBroadcastModalEvent(evt)}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/80 text-cyan-300 hover:text-white border border-cyan-700/60 text-xs font-bold flex items-center gap-1.5 transition-colors"
                    title="Gửi Email broadcast sự kiện này tới toàn bộ khách hàng"
                  >
                    <Mail size={13} />
                    <span className="hidden sm:inline">Gửi Email Toàn Sàn</span>
                  </button>
                  <button
                    onClick={() => handleOpenEdit(evt)}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 transition-colors"
                    title="Chỉnh sửa"
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(evt.id)}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 border border-zinc-800 transition-colors"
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

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <Sparkles className="text-amber-400 w-5 h-5" />
                {editingEvent ? 'Chỉnh Sửa Sự Kiện' : 'Tạo Sự Kiện Mới'}
              </h3>
              <button onClick={() => setShowModal(false)} className="p-1 text-zinc-400 hover:text-white">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase">Tên sự kiện *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Giờ Vàng Hoàn Tiền 15%..."
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase">Loại sự kiện</label>
                  <select
                    value={formData.type}
                    onChange={(e: any) => setFormData(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500"
                  >
                    <option value="DISCOUNT">Giảm giá đơn hàng</option>
                    <option value="CASHBACK">Hoàn tiền nạp ví</option>
                    <option value="LEADERBOARD">Đua top BXH nhận thưởng</option>
                    <option value="GIFTCODE">Phát mã Voucher / Quà</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase">Trạng thái</label>
                  <select
                    value={formData.status}
                    onChange={(e: any) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500"
                  >
                    <option value="ACTIVE">Đang chạy</option>
                    <option value="UPCOMING">Sắp tới</option>
                    <option value="ENDED">Đã kết thúc</option>
                  </select>
                </div>
              </div>

              {/* Tùy chỉnh Ngân sách Hệ thống & Giới hạn Slot tham gia */}
              <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase">
                      Tổng ngân sách (VND) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={formData.budgetTotal ?? 0}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          budgetTotal: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-emerald-400 font-mono font-bold outline-none focus:border-amber-500"
                    />
                    <div className="text-[10px] text-zinc-500 mt-1">
                      {(Number(formData.budgetTotal) || 0) > 0
                        ? `${(Number(formData.budgetTotal) || 0).toLocaleString('vi-VN')} đ`
                        : '0 đ = Không giới hạn ngân sách'}
                    </div>
                  </div>

                  <div>
                    <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase">
                      Đã chi / Giải ngân (VND)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={formData.budgetSpent ?? 0}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          budgetSpent: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-rose-400 font-mono font-bold outline-none focus:border-amber-500"
                    />
                    <div className="text-[10px] text-zinc-500 mt-1">
                      Còn lại:{' '}
                      <span className="text-emerald-400 font-mono font-semibold">
                        {Math.max(
                          0,
                          (Number(formData.budgetTotal) || 0) - (Number(formData.budgetSpent) || 0)
                        ).toLocaleString('vi-VN')}{' '}
                        đ
                      </span>
                    </div>
                  </div>
                </div>

                {/* Chọn nhanh mức ngân sách */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-zinc-500 font-semibold mr-1">Chọn nhanh:</span>
                  {[
                    { label: '1M', value: 1000000 },
                    { label: '5M', value: 5000000 },
                    { label: '10M', value: 10000000 },
                    { label: '20M', value: 20000000 },
                    { label: '50M', value: 50000000 },
                  ].map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, budgetTotal: preset.value }))
                      }
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold font-mono border transition-colors cursor-pointer ${
                        Number(formData.budgetTotal) === preset.value
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Giới hạn số Slot tham gia */}
                <div className="pt-2.5 border-t border-zinc-800/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-zinc-400 text-xs font-bold uppercase flex items-center gap-1.5">
                      <Users size={13} className="text-cyan-400 shrink-0" />
                      <span>Giới hạn Slot tham gia</span>
                    </label>
                    <span className="text-[10px] text-zinc-500">0 = Không giới hạn</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={formData.maxSlots ?? 0}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          maxSlots: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                        }))
                      }
                      placeholder="0 (Không giới hạn)"
                      className="w-full sm:w-40 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-cyan-300 font-mono font-bold outline-none focus:border-cyan-500"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: 'Mở', value: 0 },
                        { label: '50', value: 50 },
                        { label: '100', value: 100 },
                        { label: '200', value: 200 },
                        { label: '500', value: 500 },
                      ].map((slotPreset) => (
                        <button
                          key={slotPreset.value}
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, maxSlots: slotPreset.value }))
                          }
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                            Number(formData.maxSlots || 0) === slotPreset.value
                              ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                          }`}
                        >
                          {slotPreset.value === 0 ? 'Không giới hạn' : `${slotPreset.label} slot`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase">Ngày bắt đầu</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase">Ngày kết thúc</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase">Đường dẫn Banner (URL)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.bannerUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, bannerUrl: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase">Mô tả sự kiện</label>
                <textarea
                  rows={2}
                  placeholder="Mô tả ngắn gọn nội dung sự kiện..."
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-bold mb-1 uppercase">Thể lệ &amp; Điều kiện áp dụng</label>
                <textarea
                  rows={2}
                  placeholder="Nêu rõ thể lệ, điều kiện áp dụng khi đặt đơn / nạp ví..."
                  value={formData.rules || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, rules: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-amber-200 outline-none focus:border-amber-500"
                />
              </div>

              {/* Checkbox Tự động Broadcast Email */}
              <div className="pt-1">
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-cyan-950/25 border border-cyan-500/30 hover:border-cyan-500/50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={autoBroadcastOnSave}
                    onChange={(e) => setAutoBroadcastOnSave(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded bg-zinc-900 border-zinc-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-cyan-500"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-cyan-300 block">Tự động gửi Email & Thông báo Broadcast tới toàn bộ khách hàng</span>
                    <span className="text-zinc-400 text-[11px] block mt-0.5">
                      Gửi email tiếp thị sự kiện này ngay sau khi lưu để kích cầu và giữ chân khách hàng.
                    </span>
                  </div>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow-lg shadow-amber-500/20"
                >
                  Lưu Sự Kiện
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM BROADCAST EMAIL MODAL */}
      {broadcastModalEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="bg-[#0f1420] border border-cyan-500/40 rounded-3xl w-full max-w-lg shadow-[0_0_50px_rgba(6,182,212,0.25)] p-5 sm:p-7 space-y-4 relative">
            <div className="w-12 h-12 rounded-2xl bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400 mx-auto shadow-lg shadow-cyan-500/20">
              <Mail className="w-6 h-6 animate-pulse" />
            </div>

            <div className="text-center">
              <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight">
                Gửi Email Sự Kiện Toàn Sàn?
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
                Hệ thống sẽ gửi email tiếp thị và thông báo In-App sự kiện <strong className="text-cyan-300">"{broadcastModalEvent.title}"</strong> tới tất cả người dùng đã đăng ký tài khoản trên LeoRank nhằm kích cầu leo rank và giữ chân khách hàng.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-zinc-800 text-xs text-zinc-300 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-zinc-500">Tiêu đề email:</span>
                <span className="font-bold text-white text-right truncate max-w-[250px]">{broadcastModalEvent.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Thời gian sự kiện:</span>
                <span className="font-semibold text-amber-300">{broadcastModalEvent.startDate} → {broadcastModalEvent.endDate}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-zinc-800">
              <button
                type="button"
                disabled={isBroadcasting}
                onClick={() => setBroadcastModalEvent(null)}
                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs transition-colors"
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
                    <span>Đang gửi email...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Xác Nhận Gửi Toàn Sàn</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}