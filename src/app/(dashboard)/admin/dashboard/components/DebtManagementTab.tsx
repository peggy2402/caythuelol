'use client';

import { AlertTriangle, Clock, Lock, ShieldCheck, Users, Wallet } from 'lucide-react';
import Link from 'next/link';
import UserBadge from '@/components/UserBadge';

interface DebtManagementTabProps {
  stats: any;
}

export default function DebtManagementTab({ stats }: DebtManagementTabProps) {
  const boosterAvailableWallet = Number(stats?.boosterAvailableWallet ?? 0);
  const totalPendingBoosterBalance = Number(stats?.totalPendingBoosterBalance ?? 0);
  const suppliersPayable = Number(
    stats?.suppliersPayable ?? boosterAvailableWallet + totalPendingBoosterBalance,
  );
  const suppliersReceivable = Number(stats?.suppliersReceivable ?? stats?.totalBoosterDebt ?? 0);
  const boostersInDebtCount = Number(stats?.boostersInDebtCount ?? 0);

  const customerAvailableWallet = Number(stats?.customerAvailableWallet ?? 0);
  const totalEscrow = Number(stats?.totalEscrow ?? 0);
  const activeEscrowOrderCount = Number(stats?.activeEscrowOrderCount ?? 0);
  const customersPayable = Number(stats?.customersPayable ?? customerAvailableWallet + totalEscrow);

  const debtorsList: any[] = stats?.debtorsList || [];
  const topSupplierPayables: any[] = stats?.topSupplierPayables || [];
  const topCustomerPayables: any[] = stats?.topCustomerPayables || [];

  return (
    <div className="space-y-6">
      {/* Row 1: Two Symmetric Ledger Groups — Suppliers (Boosters) vs Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Khối 1: Công nợ Nhà cung cấp (Boosters) */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Users size={18} className="text-purple-400" />
                <span>Công nợ Nhà cung cấp (Boosters)</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Phân tách giữa tiền sàn phải trả Booster và công nợ Booster âm ví phải thu
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl bg-zinc-950/90 border border-purple-500/25 space-y-2">
              <span className="text-[11px] font-bold uppercase text-purple-400">
                Phải trả Boosters (Payable)
              </span>
              <p className="text-xl font-mono font-black text-white">
                {suppliersPayable.toLocaleString('vi-VN')} đ
              </p>
              <div className="pt-2 border-t border-zinc-800/80 text-[11px] text-zinc-400 space-y-1">
                <div className="flex justify-between">
                  <span>Ví khả dụng:</span>
                  <span className="font-mono text-zinc-200">
                    {boosterAvailableWallet.toLocaleString('vi-VN')} đ
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="flex items-center gap-1">
                    <Clock size={11} className="text-purple-400" /> Tạm giữ 24h:
                  </span>
                  <span className="font-mono text-purple-300">
                    {totalPendingBoosterBalance.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>
            </div>

            <div
              className={`p-4 rounded-xl border space-y-2 ${
                suppliersReceivable > 0
                  ? 'bg-rose-950/20 border-rose-500/35'
                  : 'bg-zinc-950/90 border-zinc-800'
              }`}
            >
              <span
                className={`text-[11px] font-bold uppercase flex items-center gap-1.5 ${
                  suppliersReceivable > 0 ? 'text-rose-400' : 'text-zinc-400'
                }`}
              >
                <AlertTriangle size={13} />
                Phải thu từ Boosters (Receivable)
              </span>
              <p
                className={`text-xl font-mono font-black ${
                  suppliersReceivable > 0 ? 'text-rose-400' : 'text-zinc-300'
                }`}
              >
                {suppliersReceivable.toLocaleString('vi-VN')} đ
              </p>
              <p className="pt-2 border-t border-zinc-800/80 text-[11px] text-zinc-400">
                {boostersInDebtCount > 0
                  ? `${boostersInDebtCount} tài khoản đang âm ví (tạm khóa rút & nhận đơn mới)`
                  : 'Không có khoản nợ tụt điểm / tranh chấp nào'}
              </p>
            </div>
          </div>
        </div>

        {/* Khối 2: Công nợ Khách hàng (Customers) */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Wallet size={18} className="text-blue-400" />
                <span>Công nợ Khách hàng (Customers)</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Tiền khách nạp lưu trong ví và tiền cọc Escrow sàn đang giữ hộ
              </p>
            </div>
            <Link href="/admin/deposits" className="text-xs text-amber-400 hover:underline font-medium">
              Sổ Escrow →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl bg-zinc-950/90 border border-blue-500/25 space-y-2">
              <span className="text-[11px] font-bold uppercase text-blue-400">
                Tổng phải trả Khách (Payable)
              </span>
              <p className="text-xl font-mono font-black text-white">
                {customersPayable.toLocaleString('vi-VN')} đ
              </p>
              <div className="pt-2 border-t border-zinc-800/80 text-[11px] text-zinc-400 space-y-1">
                <div className="flex justify-between">
                  <span>Ví khả dụng Khách:</span>
                  <span className="font-mono text-blue-300">
                    {customerAvailableWallet.toLocaleString('vi-VN')} đ
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="flex items-center gap-1">
                    <Lock size={11} className="text-amber-400" /> Escrow ({activeEscrowOrderCount} đơn):
                  </span>
                  <span className="font-mono text-amber-300">
                    {totalEscrow.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-950/15 border border-emerald-500/25 space-y-2">
              <span className="text-[11px] font-bold uppercase text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck size={13} />
                Tổng Nghĩa vụ Toàn Sàn
              </span>
              <p className="text-xl font-mono font-black text-emerald-400">
                {(suppliersPayable + customersPayable).toLocaleString('vi-VN')} đ
              </p>
              <p className="pt-2 border-t border-zinc-800/80 text-[11px] text-zinc-400">
                = Phải trả Boosters + Phải trả Khách hàng (phải luôn ≤ Tiền mặt ngân hàng thật)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Detailed Lists — Debtors + Top Payables */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Danh sách tài khoản đang âm ví / có công nợ */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
          <h4 className="text-sm font-bold text-rose-400 uppercase tracking-wider flex items-center gap-2">
            <AlertTriangle size={15} />
            <span>Tài khoản đang nợ sàn ({debtorsList.length})</span>
          </h4>
          {debtorsList.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
              Không có tài khoản nào đang âm ví.
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {debtorsList.map((u) => (
                <div
                  key={u._id}
                  className="p-3 rounded-xl bg-zinc-950/80 border border-rose-500/20 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span className="truncate">{u.username}</span>
                      <UserBadge role={u.role} size="xs" />
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">{u.email}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-bold text-rose-400">
                      {Number(u.wallet_balance || 0).toLocaleString('vi-VN')} đ
                    </div>
                    {u.debt_info?.ban_deadline && (
                      <div className="text-[10px] text-zinc-500">
                        Hạn: {new Date(u.debt_info.ban_deadline).toLocaleDateString('vi-VN')}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Boosters có số dư phải trả lớn nhất */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
          <h4 className="text-sm font-bold text-purple-400 uppercase tracking-wider">
            Phải trả Boosters lớn nhất ({topSupplierPayables.length})
          </h4>
          {topSupplierPayables.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
              Tất cả ví Booster hiện đang là 0 đ.
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {topSupplierPayables.map((b) => (
                <div
                  key={b._id}
                  className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{b.username}</div>
                    <div className="text-[11px] text-zinc-500">
                      Chờ 24h: {Number(b.pending_balance || 0).toLocaleString('vi-VN')} đ
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-bold text-purple-300">
                      {(Number(b.wallet_balance || 0) + Number(b.pending_balance || 0)).toLocaleString('vi-VN')} đ
                    </div>
                    <div className="text-[10px] text-zinc-500">Tổng phải trả</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Khách hàng có số dư ví lớn nhất */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
          <h4 className="text-sm font-bold text-blue-400 uppercase tracking-wider">
            Ví Khách hàng lớn nhất ({topCustomerPayables.length})
          </h4>
          {topCustomerPayables.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
              Tất cả ví Khách hàng hiện đang là 0 đ.
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {topCustomerPayables.map((c) => (
                <div
                  key={c._id}
                  className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{c.username}</div>
                    <div className="text-[11px] text-zinc-500 truncate">{c.email}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-bold text-blue-400">
                      {Number(c.wallet_balance || 0).toLocaleString('vi-VN')} đ
                    </div>
                    <div className="text-[10px] text-zinc-500">Khả dụng</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
