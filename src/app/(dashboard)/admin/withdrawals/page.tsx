'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import ConfirmModal from '@/components/ui/confirm-modal';
import { CheckCircle2, XCircle, Loader2, Settings, ChevronLeft, ChevronRight, Eye, Wallet, History, AlertTriangle, TrendingUp, ArrowDownLeft, X, FileText, Ban, Clock, QrCode, ZoomIn, ZoomOut } from 'lucide-react';

const buildVietQrUrl = (bankName?: string, acc?: string, holder?: string, amount?: number) => {
  const params = new URLSearchParams({
    bank: (bankName || '').trim(),
    acc: (acc || '').trim(),
    template: 'qronly',
    showinfo: 'false',
    holder: (holder || '').trim(),
  });
  if (amount && amount > 0) {
    params.set('amount', String(Math.round(amount)));
  }
  return `https://vietqr.app/img?${params.toString()}`;
};

const REJECT_REASON_PRESETS = [
  'Thông tin tài khoản ngân hàng không chính xác hoặc không trùng khớp tên chủ thẻ',
  'Tài khoản có dấu hiệu bất thường, tạm hoãn để đối soát bảo mật',
  'Cần xác minh danh tính chủ tài khoản trước khi giải ngân (KYC)',
  'Người dùng yêu cầu hủy lệnh rút tiền để tiếp tục sử dụng số dư ví',
  'Tài khoản đang có tranh chấp khiếu nại đơn hàng chưa giải quyết xong',
];

interface Withdrawal {
  _id: string;
  userId: { 
    _id: string;
    username: string; 
    email: string;
    role: string;
    wallet_balance: number;
    pending_balance: number;
    createdAt: string;
  };
  amount: number;
  netAmount: number;
  fee: number;
  bankInfo: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  };
  status: string;
  createdAt: string;
}

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [currentFee, setCurrentFee] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [userTransactions, setUserTransactions] = useState<any[]>([]);
  const [userStats, setUserStats] = useState<any>(null); // Thêm state cho thống kê user
  const [loadingStats, setLoadingStats] = useState(false);
  const [qrModal, setQrModal] = useState<{ withdrawal: Withdrawal | null; zoom: number }>({
    withdrawal: null,
    zoom: 1,
  });
  const [rejectModal, setRejectModal] = useState<{
    isOpen: boolean;
    withdrawal: Withdrawal | null;
    reason: string;
    submitting: boolean;
  }>({
    isOpen: false,
    withdrawal: null,
    reason: '',
    submitting: false,
  });

  const fetchWithdrawals = async (page = 1, currentLimit = limit) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/withdrawals?status=${filter}&page=${page}&limit=${currentLimit}`);
      const data = await res.json();
      if (res.ok) {
        setWithdrawals(data.withdrawals);
        if (data.pagination) {
          setTotalPages(data.pagination.totalPages);
          setCurrentPage(data.pagination.page);
        }
      }
    } catch (error) {
      toast.error('Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const fetchFee = async () => {
    try {
      const res = await fetch('/api/settings/withdraw-fee');
      const data = await res.json();
      setCurrentFee(data.fee);
    } catch (e) {}
  };

  useEffect(() => {
    fetchWithdrawals(1, limit);
    fetchFee();
  }, [filter]);

  const [feeModal, setFeeModal] = useState<{
    isOpen: boolean;
    value: string;
    submitting: boolean;
  }>({ isOpen: false, value: '', submitting: false });

  const [approveModal, setApproveModal] = useState<{
    isOpen: boolean;
    withdrawal: Withdrawal | null;
    submitting: boolean;
  }>({ isOpen: false, withdrawal: null, submitting: false });

  const handleUpdateFee = () => {
    setFeeModal({ isOpen: true, value: currentFee.toString(), submitting: false });
  };

  const executeUpdateFee = async () => {
    const parsedFee = Number(feeModal.value);
    if (feeModal.value.trim() === '' || Number.isNaN(parsedFee) || parsedFee < 0) {
      toast.error('Vui lòng nhập mức phí rút tiền hợp lệ (>= 0 đ)');
      return;
    }
    setFeeModal((prev) => ({ ...prev, submitting: true }));
    try {
      const res = await fetch('/api/settings/withdraw-fee', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fee: parsedFee }),
      });
      if (res.ok) {
        setCurrentFee(parsedFee);
        setFeeModal({ isOpen: false, value: '', submitting: false });
        toast.success('Đã cập nhật phí rút tiền');
      } else {
        toast.error('Lỗi cập nhật');
        setFeeModal((prev) => ({ ...prev, submitting: false }));
      }
    } catch {
      toast.error('Lỗi kết nối');
      setFeeModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const handleAction = async (id: string, action: 'APPROVE' | 'REJECT', reasonText?: string) => {
    const targetW = withdrawals.find((w) => w._id === id) || null;
    if (action === 'REJECT') {
      setRejectModal({
        isOpen: true,
        withdrawal: targetW,
        reason: reasonText || '',
        submitting: false,
      });
      return;
    }

    setApproveModal({ isOpen: true, withdrawal: targetW, submitting: false });
  };

  const executeApproveWithdrawal = async () => {
    if (!approveModal.withdrawal) return;
    setApproveModal((prev) => ({ ...prev, submitting: true }));
    try {
      const res = await fetch('/api/admin/withdrawals/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ withdrawalId: approveModal.withdrawal._id, action: 'APPROVE' }),
      });

      if (res.ok) {
        toast.success('Đã duyệt yêu cầu rút tiền thành công');
        setApproveModal({ isOpen: false, withdrawal: null, submitting: false });
        fetchWithdrawals(currentPage, limit);
        window.dispatchEvent(new CustomEvent('admin-badges-updated'));
      } else {
        toast.error('Thao tác thất bại');
        setApproveModal((prev) => ({ ...prev, submitting: false }));
      }
    } catch {
      toast.error('Lỗi kết nối');
      setApproveModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectModal.withdrawal) return;
    const finalReason = rejectModal.reason.trim();
    if (!finalReason) {
      toast.error('Vui lòng nhập hoặc chọn lý do từ chối');
      return;
    }

    setRejectModal((prev) => ({ ...prev, submitting: true }));
    try {
      const res = await fetch('/api/admin/withdrawals/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          withdrawalId: rejectModal.withdrawal._id,
          action: 'REJECT',
          reason: finalReason,
        }),
      });

      if (res.ok) {
        toast.success('Đã từ chối rút tiền và hoàn tiền về ví cho người dùng');
        setRejectModal({ isOpen: false, withdrawal: null, reason: '', submitting: false });
        fetchWithdrawals(currentPage, limit);
        window.dispatchEvent(new CustomEvent('admin-badges-updated'));
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.message || 'Thao tác thất bại');
        setRejectModal((prev) => ({ ...prev, submitting: false }));
      }
    } catch (e) {
      toast.error('Lỗi kết nối');
      setRejectModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const formatCurrency = (amount: number | null | undefined) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount) || 0);

  const handleViewUserStats = async (user: any, withdrawalAmount: number) => {
    setSelectedUser(user);
    setLoadingStats(true);
    try {
        // Gọi song song 2 API: Lấy thống kê giao dịch & Lấy thông tin User chi tiết (để fix lỗi thiếu ngày tham gia/số dư)
        const [resStats, resUser] = await Promise.all([
            fetch(`/api/admin/users/${user._id}/stats`),
            fetch(`/api/admin/users/${user._id}`) 
        ]);

        const dataStats = await resStats.json();

        if (resStats.ok) {
            setUserStats(dataStats.stats);
            setUserTransactions(dataStats.recentTransactions);
        } else {
            toast.error(dataStats.error || 'Lỗi tải thống kê user');
            setUserStats(null);
        }

        // Cập nhật selectedUser với thông tin đầy đủ nhất từ server (có createdAt, wallet_balance)
        if (resUser.ok) {
            const dataUser = await resUser.json();
            if (dataUser.user) {
                // Merge dữ liệu cũ và mới để đảm bảo không bị mất các field
                setSelectedUser((prev: any) => ({ ...prev, ...dataUser.user }));
            } else {
                console.warn('API User details returned empty user object');
            }
        }
    } catch (e) {
        toast.error('Lỗi tải dữ liệu chi tiết');
    } finally {
        setLoadingStats(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white">Yêu cầu Rút tiền</h1>
          <p className="text-zinc-400 text-sm">Duyệt và xử lý các khoản thanh toán cho Booster/User</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            onClick={handleUpdateFee}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors text-sm font-medium"
          >
            <Settings className="w-4 h-4" />
            Phí: {formatCurrency(currentFee)}
          </button>
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 text-white"
          >
            <option value="ALL">Tất cả</option>
            <option value="PENDING">Đang chờ</option>
            <option value="COMPLETED">Đã duyệt</option>
            <option value="REJECTED">Đã từ chối</option>
          </select>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
          <thead className="bg-zinc-950 text-zinc-400 uppercase text-xs">
            <tr>
              <th className="px-6 py-4">User</th>
              <th className="px-6 py-4">Ngân hàng</th>
              <th className="px-6 py-4">Số tiền (Net)</th>
              <th className="px-6 py-4">Trạng thái</th>
              <th className="px-6 py-4 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500"/></td></tr>
            ) : withdrawals.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-zinc-500">Không có yêu cầu nào</td></tr>
            ) : (
              withdrawals.map((w) => (
                <tr key={w._id} className="hover:bg-zinc-800/50">
                  <td className="px-6 py-4">
                    <div className="font-bold text-white">
                      {w.userId?.username} <span className="text-zinc-500 font-normal">- {w.userId?.role}</span>
                    </div>
                    <div className="text-xs text-zinc-500">{new Date(w.createdAt).toLocaleString('vi-VN')}</div>
                  </td>
                  <td className="px-6 py-4"><div className="text-white font-medium">{w.bankInfo.bankName}</div><div className="text-xs text-zinc-400">{w.bankInfo.accountNumber}</div><div className="text-xs text-zinc-500 uppercase">{w.bankInfo.accountHolder}</div></td>
                  <td className="px-6 py-4"><div className="font-bold text-green-400">{formatCurrency(w.netAmount)}</div><div className="text-xs text-zinc-500">Gốc: {formatCurrency(w.amount)} | Phí: {formatCurrency(w.fee)}</div></td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs font-bold ${w.status === 'PENDING' ? 'bg-yellow-500/10 text-yellow-500' : w.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>{w.status}</span></td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button
                      onClick={() => setQrModal({ withdrawal: w, zoom: 1 })}
                      className="p-2 bg-cyan-500/15 text-cyan-400 hover:bg-cyan-500 hover:text-zinc-950 rounded-lg transition-colors"
                      title="Mở mã QR chuyển khoản"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleViewUserStats(w.userId, w.amount)}
                      className="p-2 bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white rounded-lg transition-colors"
                      title="Xem thông tin tài chính"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {w.status === 'PENDING' && (<><button onClick={() => handleAction(w._id, 'APPROVE')} className="p-2 bg-green-600/20 text-green-500 hover:bg-green-600 hover:text-white rounded-lg transition-colors"><CheckCircle2 className="w-4 h-4" /></button><button onClick={() => handleAction(w._id, 'REJECT')} className="p-2 bg-red-600/20 text-red-500 hover:bg-red-600 hover:text-white rounded-lg transition-colors"><XCircle className="w-4 h-4" /></button></>)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>

        {/* Mobile Card List */}
        <div className="md:hidden">
            {loading ? (
              <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500"/></div>
            ) : withdrawals.length === 0 ? (
              <div className="p-8 text-center text-zinc-500">Không có yêu cầu nào</div>
            ) : (
              withdrawals.map((w) => (
                <div key={w._id} className="p-4 border-b border-zinc-800 last:border-0 space-y-3 hover:bg-zinc-800/30 transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                        <div className="font-bold text-white text-sm">
                        {w.userId?.username} <span className="text-zinc-500 font-normal text-xs">- {w.userId?.role}</span>
                        </div>
                        <div className="text-xs text-zinc-500">{new Date(w.createdAt).toLocaleString('vi-VN')}</div>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${w.status === 'PENDING' ? 'bg-yellow-500/10 text-yellow-500' : w.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>{w.status}</span>
                  </div>

                  <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 text-xs space-y-1">
                    <div className="flex justify-between"><span className="text-zinc-500">Ngân hàng:</span> <span className="text-white font-medium">{w.bankInfo.bankName}</span></div>
                    <div className="flex justify-between"><span className="text-zinc-500">Số TK:</span> <span className="text-white font-mono">{w.bankInfo.accountNumber}</span></div>
                    <div className="flex justify-between"><span className="text-zinc-500">Chủ TK:</span> <span className="text-white uppercase">{w.bankInfo.accountHolder}</span></div>
                  </div>

                  <div className="flex justify-between items-center bg-zinc-900/50 p-2 rounded-lg">
                    <div className="text-xs text-zinc-500">
                        <div>Gốc: {formatCurrency(w.amount)}</div>
                        <div>Phí: {formatCurrency(w.fee)}</div>
                    </div>
                    <div className="text-right">
                        <div className="text-[10px] text-zinc-400">Thực nhận</div>
                        <div className="font-bold text-green-400 text-base">{formatCurrency(w.netAmount)}</div>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => setQrModal({ withdrawal: w, zoom: 1 })}
                      className="flex-1 py-2 px-3 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <QrCode className="w-4 h-4 shrink-0" />
                      <span>Mã QR</span>
                    </button>
                    <button
                      onClick={() => setQrModal({ withdrawal: w, zoom: 1 })}
                      className="p-2 bg-cyan-500/15 text-cyan-400 hover:bg-cyan-500 hover:text-zinc-950 rounded-lg transition-colors"
                      title="Mở mã QR chuyển khoản"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleViewUserStats(w.userId, w.amount)}
                      className="flex-1 py-2 bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white rounded-lg transition-colors flex items-center justify-center gap-2 text-xs font-medium"
                    >
                      <Eye className="w-3 h-3" /> Chi tiết
                    </button>
                    {w.status === 'PENDING' && (
                        <>
                            <button onClick={() => handleAction(w._id, 'APPROVE')} className="flex-1 py-2 bg-green-600/20 text-green-500 hover:bg-green-600 hover:text-white rounded-lg transition-colors flex items-center justify-center gap-2 text-xs font-medium"><CheckCircle2 className="w-3 h-3" /> Duyệt</button>
                            <button onClick={() => handleAction(w._id, 'REJECT')} className="flex-1 py-2 bg-red-600/20 text-red-500 hover:bg-red-600 hover:text-white rounded-lg transition-colors flex items-center justify-center gap-2 text-xs font-medium"><XCircle className="w-3 h-3" /> Từ chối</button>
                        </>
                    )}
                  </div>
                </div>
              ))
            )}
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <span>Hiển thị</span>
            <select 
              value={limit} 
              onChange={(e) => {
                const newLimit = Number(e.target.value);
                setLimit(newLimit);
                fetchWithdrawals(1, newLimit);
              }}
              className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 focus:outline-none focus:border-zinc-700"
            >
              {[5, 10, 20, 30, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <span>dòng / trang</span>
          </div>

          {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchWithdrawals(currentPage - 1, limit)}
              disabled={currentPage === 1}
              className="p-2 rounded-lg hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-zinc-400" />
            </button>
            <span className="text-sm text-zinc-400">
              Trang <span className="text-white font-medium">{currentPage}</span> / {totalPages}
            </span>
            <button
              onClick={() => fetchWithdrawals(currentPage + 1, limit)}
              disabled={currentPage === totalPages}
              className="p-2 rounded-lg hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-zinc-400" />
            </button>
          </div>
          )}
        </div>
      </div>

      {/* User Stats Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-3xl shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-950 rounded-t-2xl">
              <div className="flex flex-col">
                <div className="flex items-center gap-2 text-lg font-bold text-white">
                  <Wallet className="w-5 h-5 text-blue-500" />
                  Kiểm tra nguồn tiền (Audit)
                </div>

                <div className="text-zinc-400 text-sm flex items-center gap-2">
                  User: <span className="text-white font-bold">{selectedUser.username}</span>
                </div>
                <span className="text-blue-400 text-sm">
                  Vai trò: {selectedUser.role} 
                </span>
              </div>
              <button onClick={() => setSelectedUser(null)} className="text-zinc-400 hover:text-white transition-colors">
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Risk Analysis */}
              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                  <h4 className="text-sm font-bold text-zinc-400 uppercase mb-3 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-500" /> Phân tích nguồn tiền & Trạng thái số dư
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div className="bg-zinc-900 p-3 rounded-lg border border-zinc-800">
                          <span className="text-zinc-500 text-xs block mb-1">Ngày tham gia</span>
                          <span className="text-white font-medium">{selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString('vi-VN') : 'N/A'}</span>
                      </div>
                      <div className="bg-zinc-900 p-3 rounded-lg border border-zinc-800">
                          <span className="text-zinc-500 text-xs block mb-1">Khả dụng để rút</span>
                          <span className="text-emerald-400 font-bold font-mono">{formatCurrency(selectedUser.wallet_balance)}</span>
                      </div>
                      <div className="bg-zinc-900 p-3 rounded-lg border border-zinc-800">
                          <span className="text-zinc-500 text-xs block mb-1">Đang chờ xử lý (Hold 24h)</span>
                          <span className="text-amber-400 font-bold font-mono">{formatCurrency(selectedUser.pending_balance ?? userStats?.pendingBalance)}</span>
                      </div>
                      <div className="bg-zinc-900 p-3 rounded-lg border border-zinc-800">
                          <span className="text-zinc-500 text-xs block mb-1">Tổng tài sản ví</span>
                          <span className="text-cyan-400 font-bold font-mono">{formatCurrency((Number(selectedUser.wallet_balance) || 0) + (Number(selectedUser.pending_balance ?? userStats?.pendingBalance) || 0))}</span>
                      </div>
                  </div>
              </div>

              {/* Chi tiết đơn hàng đang tạm giữ 24h chờ khiếu nại (Escrow Hold) */}
              {(selectedUser.pending_balance > 0 || (userStats?.heldOrders && userStats.heldOrders.length > 0)) && (
                <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-3">
                  <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                    <Clock className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
                    <span>Khoản tiền đang tạm giữ đối soát Escrow 24h</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Tài khoản có <strong className="text-amber-300">{formatCurrency(selectedUser.pending_balance || userStats?.totalHeldEscrow)}</strong> tiền công từ đơn mới hoàn tất đang trong thời hạn khiếu nại 24h. Khoản này <strong className="text-rose-400">CHƯA ĐƯỢC PHÉP RÚT</strong> để bảo đảm quyền khiếu nại của khách hàng. Chỉ duyệt rút tối đa trên số dư khả dụng <strong className="text-emerald-400">{formatCurrency(selectedUser.wallet_balance)}</strong>.
                  </p>
                  {userStats?.heldOrders && userStats.heldOrders.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-amber-500/20">
                      <div className="text-xs text-zinc-400 font-semibold">Danh sách đơn hàng đang chờ khiếu nại:</div>
                      {userStats.heldOrders.map((ho: any) => (
                        <div key={ho.orderCode} className="flex justify-between items-center text-xs bg-zinc-900/90 p-2.5 rounded-lg border border-zinc-800">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-blue-400">#{ho.orderCode}</span>
                            <span className="text-zinc-500">•</span>
                            <span className="text-zinc-400">Tạm giữ:</span>
                            <strong className="text-amber-300 font-mono">{formatCurrency(ho.amount)}</strong>
                          </div>
                          <div className="text-zinc-400 text-[11px] flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-amber-400" />
                            <span>Hạn chót: {ho.holdUntil ? `${new Date(ho.holdUntil).toLocaleTimeString('vi-VN')} • ${new Date(ho.holdUntil).toLocaleDateString('vi-VN')}` : 'Đang đối soát'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Balances */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-blue-900/10 rounded-xl border border-blue-500/20">
                  <div className="text-sm text-blue-400 mb-1 font-bold flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" /> Nguồn thu (Credit)
                  </div>
                  <div className="text-xs text-zinc-400 mt-2 space-y-1.5">
                      <p className="flex justify-between">
                        <span>• Nạp tiền:</span> 
                        <span className="text-white font-mono">{userStats ? formatCurrency(userStats.totalDeposit ?? userStats.totalDeposits) : '...'}</span>
                      </p>
                      <p className="flex justify-between">
                        <span>• Tiền công đã giải ngân:</span> 
                        <span className="text-emerald-400 font-mono">{userStats ? formatCurrency(userStats.totalEarned) : '...'}</span>
                      </p>
                      {(selectedUser.pending_balance > 0 || userStats?.pendingBalance > 0) && (
                        <p className="flex justify-between text-amber-400/90 pt-1 border-t border-zinc-800/60">
                          <span>• Tiền công đang giữ (Escrow):</span> 
                          <span className="font-mono font-bold">{formatCurrency(selectedUser.pending_balance ?? userStats?.pendingBalance)}</span>
                        </p>
                      )}
                  </div>
                </div>
                <div className="p-4 bg-red-900/10 rounded-xl border border-red-500/20">
                  <div className="text-sm text-red-400 mb-1 font-bold flex items-center gap-2">
                      <ArrowDownLeft className="w-4 h-4" /> Đã chi (Debit)
                  </div>
                  <div className="text-xs text-zinc-400 mt-2 space-y-1.5">
                      <p className="flex justify-between">
                        <span>• Rút tiền đã duyệt:</span> <span className="text-white font-mono">{userStats ? formatCurrency(userStats.totalWithdrawal ?? userStats.totalWithdrawals) : '...'}</span>
                      </p>
                      <p className="flex justify-between"><span>• Thuê Booster:</span> <span className="text-white font-mono">{userStats ? formatCurrency(userStats.totalSpent) : '...'}</span></p>
                  </div>
                </div>
              </div>

              {/* Recent Transactions */}
              <div>
                <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                  <History className="w-4 h-4 text-zinc-400" /> Giao dịch gần đây
                </h4>
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden">
                  {loadingStats ? (
                    <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500"/></div>
                  ) : userTransactions.length === 0 ? (
                    <div className="p-8 text-center text-zinc-500">Chưa có giao dịch nào</div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-zinc-900 text-zinc-500">
                        <tr>
                          <th className="px-4 py-2">Thời gian</th>
                          <th className="px-4 py-2">Loại</th>
                          <th className="px-4 py-2 text-right">Số tiền</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                        {userTransactions.map((tx: any) => (
                          <tr key={tx._id}>
                            <td className="px-4 py-3 text-zinc-400">{new Date(tx.createdAt).toLocaleString('vi-VN')}</td>
                            <td className="px-4 py-3">
                                <div className="text-white font-medium text-xs">{tx.description && !tx.description.startsWith('BankAPINotify') ? tx.description : (tx.type === 'DEPOSIT' ? 'Nạp tiền vào tài khoản' : tx.type)}</div>
                                <div className="text-[10px] text-zinc-500 font-mono">{tx.type}</div>
                            </td>
                            {/* SỬA LỖI HIỂN THỊ +- : Dùng logic check amount > 0 */}
                            <td className="px-4 py-3 text-right">
                                <span className={`font-bold font-mono ${tx.amount > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                    {tx.amount > 0 ? '+' : ''}{formatCurrency(tx.amount)}
                                </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REJECT WITHDRAWAL MODAL - Gọn gàng, chiều cao tối ưu */}
      {rejectModal.isOpen && rejectModal.withdrawal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between py-3.5 px-4 border-b border-zinc-800 bg-red-950/20">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
                  <Ban className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">Từ chối yêu cầu rút tiền</h3>
                  <p className="text-[11px] text-zinc-400">Hoàn tiền lại vào ví của người dùng</p>
                </div>
              </div>
              <button
                onClick={() => setRejectModal({ isOpen: false, withdrawal: null, reason: '', submitting: false })}
                className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-3">
              {/* Order Info Card (Grid 2 cột gọn gàng) */}
              <div className="p-2.5 bg-zinc-900/70 rounded-xl border border-zinc-800/80 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase font-semibold">Người yêu cầu</span>
                  <span className="text-white font-bold truncate block">
                    {rejectModal.withdrawal.userId?.username}{' '}
                    <span className="text-zinc-500 font-normal">({rejectModal.withdrawal.userId?.role})</span>
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase font-semibold">Ngân hàng</span>
                  <span className="text-zinc-300 font-mono truncate block" title={`${rejectModal.withdrawal.bankInfo.bankName} - ${rejectModal.withdrawal.bankInfo.accountNumber}`}>
                    {rejectModal.withdrawal.bankInfo.bankName} - {rejectModal.withdrawal.bankInfo.accountNumber}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase font-semibold">Số tiền rút gốc</span>
                  <span className="text-white font-mono font-bold block">
                    {formatCurrency(rejectModal.withdrawal.amount)}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase font-semibold">Thực nhận sau phí</span>
                  <span className="text-emerald-400 font-mono font-bold block">
                    {formatCurrency(rejectModal.withdrawal.netAmount)}
                  </span>
                </div>
              </div>

              {/* Quick Preset Dropdown & Reason Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-400" /> Lý do từ chối <span className="text-red-400">*</span>:
                  </label>
                  <span className="text-[10px] text-zinc-500">Hoặc chọn mẫu:</span>
                </div>
                
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      setRejectModal((prev) => ({ ...prev, reason: e.target.value }));
                    }
                  }}
                  className="w-full mb-2 bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-red-500/50 cursor-pointer"
                  defaultValue=""
                >
                  <option value="" disabled>-- Chọn mẫu lý do từ chối nhanh --</option>
                  {REJECT_REASON_PRESETS.map((preset, idx) => (
                    <option key={idx} value={preset} className="bg-zinc-900 text-white py-1">
                      {preset}
                    </option>
                  ))}
                </select>

                <textarea
                  rows={2}
                  value={rejectModal.reason}
                  onChange={(e) => setRejectModal((prev) => ({ ...prev, reason: e.target.value }))}
                  placeholder="Nhập lý do chi tiết để người dùng nhận được thông báo rõ ràng..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 resize-none"
                />
              </div>

              {/* Warning Notice (Nhỏ gọn) */}
              <div className="py-2 px-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-400 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="leading-tight">
                  Hủy lệnh rút và <strong>tự động hoàn {formatCurrency(rejectModal.withdrawal.amount)}</strong> vào ví của {rejectModal.withdrawal.userId?.username}.
                </span>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2.5 py-3 px-4 border-t border-zinc-800/80 bg-zinc-950">
              <button
                type="button"
                disabled={rejectModal.submitting}
                onClick={() => setRejectModal({ isOpen: false, withdrawal: null, reason: '', submitting: false })}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={rejectModal.submitting || !rejectModal.reason.trim()}
                onClick={handleConfirmReject}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:hover:bg-red-600 transition-colors flex items-center gap-1.5 shadow-md shadow-red-600/20 active:scale-95"
              >
                {rejectModal.submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang xử lý...
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5" /> Xác nhận từ chối & Hoàn tiền
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cập nhật Phí Rút Tiền */}
      <ConfirmModal
        isOpen={feeModal.isOpen}
        onClose={() => setFeeModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={executeUpdateFee}
        isLoading={feeModal.submitting}
        variant="info"
        title="Cập nhật phí rút tiền hệ thống"
        description="Mức phí này sẽ được trừ tự động trên mỗi lệnh rút tiền thành công của người dùng."
        confirmText="Lưu mức phí mới"
      >
        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Phí rút tiền mới (VNĐ)</label>
          <input
            type="number"
            min="0"
            step="1000"
            value={feeModal.value}
            onChange={(e) => setFeeModal((prev) => ({ ...prev, value: e.target.value }))}
            placeholder="VD: 5000"
            className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm font-mono text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>
      </ConfirmModal>

      {/* Modal Xác nhận Đã Chuyển Khoản */}
      <ConfirmModal
        isOpen={approveModal.isOpen}
        onClose={() => setApproveModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={executeApproveWithdrawal}
        isLoading={approveModal.submitting}
        variant="success"
        title="Xác nhận duyệt & đã chuyển khoản"
        description="Chỉ bấm xác nhận sau khi bạn đã chuyển tiền thành công tới tài khoản ngân hàng của người dùng."
        confirmText="Xác nhận đã chuyển khoản"
      >
        {approveModal.withdrawal && (
          <div className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-1.5 text-xs">
            <div className="flex justify-between text-zinc-400">
              <span>Người nhận:</span>
              <span className="font-bold text-white">@{approveModal.withdrawal.userId?.username}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Ngân hàng:</span>
              <span className="font-mono text-zinc-200">
                {approveModal.withdrawal.bankInfo?.bankName} • {approveModal.withdrawal.bankInfo?.accountNumber}
              </span>
            </div>
            <div className="flex justify-between text-zinc-400 pt-1.5 border-t border-zinc-800">
              <span>Số tiền thực chuyển:</span>
              <span className="font-mono font-bold text-emerald-400">
                {Number(approveModal.withdrawal.netAmount || approveModal.withdrawal.amount || 0).toLocaleString('vi-VN')} đ
              </span>
            </div>
          </div>
        )}
      </ConfirmModal>

      {/* Modal Mã QR Chuyển Khoản VietQR (Phóng to / Thu nhỏ) */}
      {qrModal.withdrawal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setQrModal({ withdrawal: null, zoom: 1 })}
        >
          <div
            className="w-full max-w-md bg-[#11131A] border border-zinc-800 rounded-2xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                  <QrCode className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-white truncate">
                    QR Chuyển Khoản VietQR
                  </h3>
                  <p className="text-xs text-zinc-400 truncate">
                    @{qrModal.withdrawal.userId?.username}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQrModal({ withdrawal: null, zoom: 1 })}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Khung QR có phóng to / thu nhỏ */}
            <div className="bg-white rounded-2xl p-4 flex items-center justify-center overflow-auto max-h-[55vh]">
              <img
                src={buildVietQrUrl(
                  qrModal.withdrawal.bankInfo?.bankName,
                  qrModal.withdrawal.bankInfo?.accountNumber,
                  qrModal.withdrawal.bankInfo?.accountHolder,
                  qrModal.withdrawal.netAmount,
                )}
                alt="VietQR chuyển khoản"
                style={{
                  width: `${Math.round(220 * qrModal.zoom)}px`,
                  height: `${Math.round(220 * qrModal.zoom)}px`,
                }}
                className="object-contain transition-all duration-200 select-none"
              />
            </div>

            {/* Nút Phóng to / Thu nhỏ */}
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setQrModal((prev) => ({
                    ...prev,
                    zoom: Math.max(0.75, Number((prev.zoom - 0.25).toFixed(2))),
                  }))
                }
                disabled={qrModal.zoom <= 0.75}
                className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white disabled:opacity-40 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
                <span>Thu nhỏ</span>
              </button>
              <span className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-300">
                {Math.round(qrModal.zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setQrModal((prev) => ({
                    ...prev,
                    zoom: Math.min(1.75, Number((prev.zoom + 0.25).toFixed(2))),
                  }))
                }
                disabled={qrModal.zoom >= 1.75}
                className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white disabled:opacity-40 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
                <span>Phóng to</span>
              </button>
            </div>

            {/* Thông tin chuyển khoản chi tiết */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Ngân hàng:</span>
                <span className="text-white font-semibold">{qrModal.withdrawal.bankInfo?.bankName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Số tài khoản:</span>
                <span className="text-white font-mono font-bold">{qrModal.withdrawal.bankInfo?.accountNumber}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Chủ tài khoản:</span>
                <span className="text-white uppercase font-semibold">{qrModal.withdrawal.bankInfo?.accountHolder}</span>
              </div>
              <div className="flex justify-between gap-2 pt-1.5 border-t border-zinc-800">
                <span className="text-zinc-400">Số tiền thực chuyển:</span>
                <span className="font-mono font-extrabold text-emerald-400 text-sm whitespace-nowrap">
                  {formatCurrency(qrModal.withdrawal.netAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}