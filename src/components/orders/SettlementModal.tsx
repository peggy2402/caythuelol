'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Loader2, Wallet, AlertCircle, ArrowRight, RefreshCcw, CheckCircle2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface SettlementModalProps {
    isOpen: boolean;
    onClose: () => void;
    mode: 'PAY' | 'REFUND'; // Chế độ: Thanh toán thêm hoặc Hoàn tiền
    amount: number;
    depositAmount?: number; // Truyền thêm tiền cọc vào để phân tích
    walletBalance?: number; // Chỉ cần cho mode PAY
    onConfirm: () => Promise<void>;
    isLoading: boolean;
}

export default function SettlementModal({
    isOpen,
    onClose,
    mode,
    amount,
    depositAmount = 0,
    walletBalance = 0,
    onConfirm,
    isLoading
}: SettlementModalProps) {
    const router = useRouter();
    const isPay = mode === 'PAY';
    
    // Tính toán khoản phạt Booster phải tự bỏ tiền túi ra trả (nếu số tiền hoàn > tiền cọc)
    const boosterPenalty = !isPay ? Math.max(0, amount - depositAmount) : 0;
    
    // Thiếu tiền khi: Đang là mode PAY, HOẶC mode REFUND nhưng khoản phạt lớn hơn số dư ví
    const isInsufficient = (isPay && walletBalance < amount) || (!isPay && boosterPenalty > 0 && walletBalance < boosterPenalty);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[min(680px,calc(100dvh-2rem))] overflow-hidden">
                <div className="flex items-center gap-3 p-4 sm:p-6 pb-3 sm:pb-4 border-b border-zinc-800 shrink-0">
                    <div className={`p-2.5 sm:p-3 rounded-full border shrink-0 ${isPay ? 'bg-red-500/10 border-red-500/20' : 'bg-emerald-500/10 border-emerald-500/20'}`}>
                        {isPay ? <Wallet className="w-6 h-6 text-red-500" /> : <RefreshCcw className="w-6 h-6 text-emerald-500" />}
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-bold text-white">
                            {isPay ? 'Thanh toán bổ sung' : 'Xác nhận hoàn tiền'}
                        </h3>
                        <p className="text-xs text-zinc-400">Quyết toán đơn hàng Net Wins</p>
                    </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
                    <div className="bg-zinc-950 p-3.5 sm:p-4 rounded-xl border border-zinc-800 space-y-3">
                        <div className="flex justify-between items-center gap-2 text-sm">
                            <span className="text-zinc-400 min-w-0">{isPay ? 'Số tiền cần trả:' : 'Số tiền hoàn lại khách:'}</span>
                            <span className={`font-bold font-mono text-base sm:text-lg whitespace-nowrap shrink-0 ${isPay ? 'text-red-400' : 'text-emerald-400'}`}>{amount.toLocaleString()} đ</span>
                        </div>
                        
                        {isPay && (
                            <div className="flex justify-between items-center gap-2 text-sm">
                                <span className="text-zinc-400 min-w-0">Số dư ví hiện tại:</span>
                                <span className={`font-bold font-mono whitespace-nowrap shrink-0 ${isInsufficient ? 'text-red-500' : 'text-green-500'}`}>
                                    {walletBalance.toLocaleString()} đ
                                </span>
                            </div>
                        )}

                        {!isPay && (
                            <>
                                <div className="flex justify-between items-center gap-2 text-xs text-zinc-500">
                                    <span className="min-w-0">Trích từ tiền cọc Admin giữ:</span>
                                    <span className="font-mono whitespace-nowrap shrink-0">{Math.min(amount, depositAmount).toLocaleString()} đ</span>
                                </div>
                                {boosterPenalty > 0 && (
                                    <div className="flex justify-between items-center gap-2 text-sm pt-2 border-t border-zinc-800">
                                        <span className="text-zinc-400 min-w-0">Trừ vào ví của bạn (Phạt âm điểm):</span>
                                        <span className="text-red-400 font-bold font-mono whitespace-nowrap shrink-0">-{boosterPenalty.toLocaleString()} đ</span>
                                    </div>
                                )}
                                {boosterPenalty > 0 && (
                                    <div className="flex justify-between items-center gap-2 text-sm pt-1">
                                        <span className="text-zinc-400 min-w-0">Số dư ví hiện tại:</span>
                                        <span className={`font-bold font-mono whitespace-nowrap shrink-0 ${walletBalance < boosterPenalty ? 'text-red-500' : 'text-green-500'}`}>
                                            {walletBalance.toLocaleString()} đ
                                        </span>
                                    </div>
                                )}
                            </>
                        )}

                        {isInsufficient && (
                            <div className="pt-2 border-t border-zinc-800 text-xs text-red-400 flex items-center gap-1.5">
                                <AlertCircle size={12} className="shrink-0" />
                                <span>Bạn thiếu <span className="font-mono font-bold whitespace-nowrap">{(isPay ? amount - walletBalance : boosterPenalty - walletBalance).toLocaleString()} đ</span>. Vui lòng nạp thêm.</span>
                            </div>
                        )}
                    </div>
                    
                    <p className="text-sm text-zinc-500 leading-relaxed">
                        {isPay 
                            ? 'Sau khi thanh toán, tiền sẽ được chuyển ngay vào ví của Booster và đơn hàng được cập nhật trạng thái "Đã thanh toán đủ".'
                            : boosterPenalty > 0 
                                ? 'Hệ thống sẽ hoàn cọc cho khách, đồng thời trừ tiền phạt từ ví của bạn để trả cho khách hàng.' 
                                : 'Số tiền này sẽ được trích từ khoản Tiền Cọc đang giữ để trả về ví của khách hàng. Khách không cần thanh toán thêm.'
                        }
                    </p>
                </div>

                <div className="p-4 sm:p-6 pt-3 sm:pt-4 border-t border-zinc-800 shrink-0 flex gap-3">
                    <button 
                        onClick={onClose} 
                        disabled={isLoading}
                        className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-xl transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                        Hủy bỏ
                    </button>
                    
                    {isInsufficient ? (
                        <button onClick={() => router.push('/wallet')} className="flex-1 py-2.5 bg-yellow-600 hover:bg-yellow-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 whitespace-nowrap">
                            Nạp tiền ngay <ArrowRight size={16} className="shrink-0" />
                        </button>
                    ) : (
                        <button onClick={onConfirm} disabled={isLoading} className={`flex-1 py-2.5 text-white font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg whitespace-nowrap ${isPay ? 'bg-red-600 hover:bg-red-500 shadow-red-900/20' : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20'}`}>
                            {isLoading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : (isPay ? 'Xác nhận trả' : 'Xác nhận hoàn')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}