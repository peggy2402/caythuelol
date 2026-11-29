'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquarePlus, X, Bug, Lightbulb, Loader2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';

export default function FeedbackModal() {
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState<'BUG' | 'SUGGESTION'>('BUG');
  const [feedbackText, setFeedbackText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Chọn ảnh cục bộ để preview ngay trên máy người dùng, TUYỆT ĐỐI KHÔNG gọi /api/upload tại đây
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      return toast.error("Vui lòng chỉ chọn tệp hình ảnh!");
    }

    if (file.size > 5 * 1024 * 1024) {
      return toast.error("Kích thước ảnh tối đa là 5MB!");
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackText.trim()) return toast.error("Vui lòng nhập nội dung phản hồi!");
    setIsSubmittingFeedback(true);
    try {
      let finalImageUrl = '';

      // CHỈ KHI BẤM "GỬI PHẢN HỒI" MỚI TẢI ẢNH LÊN CLOUDINARY
      if (selectedFile) {
        setIsUploadingImage(true);
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('folder', 'feedbacks');

        const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(uploadData.error || uploadData.message || "Tải ảnh đính kèm thất bại");
        }
        finalImageUrl = uploadData.url || uploadData.secure_url || '';
        setIsUploadingImage(false);
      }

      // Đính kèm token xác thực nếu người dùng đã đăng nhập
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          type: feedbackType,
          message: feedbackText.trim(),
          imageUrl: finalImageUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || "Lỗi khi gửi phản hồi");

      toast.success("Cảm ơn bạn đã đóng góp ý kiến!");
      setIsFeedbackOpen(false);
      setFeedbackText('');
      handleRemoveImage();
    } catch (error: any) {
      toast.error(error.message || "Có lỗi xảy ra, vui lòng thử lại sau.");
    } finally {
      setIsSubmittingFeedback(false);
      setIsUploadingImage(false);
    }
  };

  return (
    <>
      {/* Floating Trigger Button - Thiết kế lại giao diện Cyberpunk Gaming sang trọng */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        type="button"
        onClick={() => setIsFeedbackOpen(true)}
        className="fixed bottom-6 left-6 z-40 flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-zinc-950/85 hover:bg-zinc-900/90 backdrop-blur-xl border border-cyan-500/30 hover:border-cyan-400/80 shadow-[0_8px_30px_rgba(0,0,0,0.7)] hover:shadow-[0_0_25px_rgba(6,182,212,0.35)] transition-all duration-300 group cursor-pointer"
        title="Góp ý & Báo lỗi hệ thống"
      >
        <div className="relative flex items-center justify-center shrink-0">
          <span className="absolute w-2 h-2 rounded-full bg-cyan-400 animate-ping opacity-75" />
          <span className="relative w-2 h-2 rounded-full bg-cyan-400" />
        </div>
        <MessageSquarePlus className="w-4 h-4 text-cyan-400 group-hover:rotate-12 transition-transform duration-300" />
        <span className="text-xs font-bold text-zinc-300 group-hover:text-white transition-colors tracking-wide hidden sm:inline">
          Góp ý & Báo lỗi
        </span>
      </motion.button>

      {/* Feedback Modal */}
      <AnimatePresence>
        {isFeedbackOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-zinc-900/95 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.7)] backdrop-blur-md"
            >
              <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950/60">
                <h3 className="font-bold text-white flex items-center gap-2">
                  <MessageSquarePlus className="w-5 h-5 text-cyan-400" />
                  Góp ý & Báo lỗi hệ thống
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsFeedbackOpen(false);
                    handleRemoveImage();
                  }}
                  className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFeedbackType('BUG')}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                      feedbackType === 'BUG'
                        ? 'bg-rose-500/10 border-rose-500/50 text-rose-400 shadow-sm shadow-rose-500/10'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:bg-zinc-900'
                    }`}
                  >
                    <Bug className="w-5 h-5" />
                    <span className="text-sm font-bold">Báo lỗi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedbackType('SUGGESTION')}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                      feedbackType === 'SUGGESTION'
                        ? 'bg-amber-500/10 border-amber-500/50 text-amber-400 shadow-sm shadow-amber-500/10'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:bg-zinc-900'
                    }`}
                  >
                    <Lightbulb className="w-5 h-5" />
                    <span className="text-sm font-bold">Góp ý cải tiến</span>
                  </button>
                </div>

                <textarea
                  autoFocus
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder={
                    feedbackType === 'BUG'
                      ? 'Mô tả chi tiết lỗi bạn gặp phải (Ví dụ: Không nạp được tiền, Web bị giật...)'
                      : 'Bạn muốn hệ thống có thêm tính năng gì hoặc cần cải thiện điểm nào?'
                  }
                  className="w-full h-28 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:border-cyan-500 outline-none resize-none placeholder:text-zinc-600 transition-colors"
                />

                {!previewUrl ? (
                  <div className="relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      disabled={isSubmittingFeedback}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                    />
                    <div className="w-full border-2 border-dashed border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-cyan-500/50 hover:bg-zinc-900 rounded-xl p-4 flex flex-col items-center justify-center gap-2 text-sm transition-colors">
                      <UploadCloud className="w-5 h-5 text-cyan-400" />
                      <span>Tải lên ảnh màn hình (Chỉ lưu khi bấm gửi)</span>
                    </div>
                  </div>
                ) : (
                  <div className="relative w-full h-28 rounded-xl overflow-hidden border border-zinc-800 group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover opacity-80 group-hover:opacity-50 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-sm flex items-center gap-2 shadow-lg shadow-rose-900/30 cursor-pointer transition-all"
                      >
                        <X className="w-4 h-4" /> Gỡ ảnh
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSubmitFeedback}
                  disabled={isSubmittingFeedback}
                  className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-[0_0_20px_rgba(6,182,212,0.3)] cursor-pointer"
                >
                  {isSubmittingFeedback ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>{isUploadingImage ? 'Đang tải ảnh lên...' : 'Đang gửi phản hồi...'}</span>
                    </>
                  ) : (
                    'Gửi phản hồi'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
