'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarClock,
  Send,
  Upload,
  Loader2,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  ExternalLink,
  Hash,
  Film,
  Image as ImageIcon,
  FileText,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  X,
  Type,
  Images,
  Video,
  Clapperboard,
  Link2,
  LayoutGrid,
  List,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { compressVideoForUpload } from '@/lib/video-compressor';
import ConfirmModal from '@/components/ui/confirm-modal';
import SocialPlatformIcon from './SocialPlatformIcon';
import {
  HASHTAG_PACKS,
  type SocialAccountItem,
  type SocialMediaType,
  type SocialPlatform,
  type SocialPostFormat,
  type SocialPostItem,
} from '../types';

const POST_FORMAT_OPTIONS: {
  id: SocialPostFormat;
  label: string;
  hint: string;
  supported: SocialPlatform[];
}[] = [
  { id: 'TEXT', label: 'Text', hint: 'FB • Threads • X', supported: ['FACEBOOK', 'THREADS', 'X'] },
  { id: 'IMAGE', label: 'Ảnh đơn', hint: 'FB • IG • Threads • X', supported: ['FACEBOOK', 'INSTAGRAM', 'THREADS', 'X'] },
  { id: 'CAROUSEL', label: 'Album / Carousel', hint: 'FB • IG • Threads (2–10 ảnh)', supported: ['FACEBOOK', 'INSTAGRAM', 'THREADS'] },
  { id: 'VIDEO', label: 'Video', hint: 'FB • TikTok • YouTube • Threads • IG', supported: ['FACEBOOK', 'TIKTOK', 'YOUTUBE', 'THREADS', 'INSTAGRAM', 'X'] },
  { id: 'REEL', label: 'Reel / Short', hint: 'TikTok • YT Shorts • IG Reels • FB', supported: ['TIKTOK', 'YOUTUBE', 'INSTAGRAM', 'FACEBOOK', 'THREADS'] },
  { id: 'STORY', label: 'Story (24h)', hint: 'FB Page • IG Story', supported: ['FACEBOOK', 'INSTAGRAM'] },
  { id: 'LINK', label: 'Chia sẻ Link', hint: 'FB • Threads • X', supported: ['FACEBOOK', 'THREADS', 'X'] },
];

interface Props {
  posts: SocialPostItem[];
  accounts: SocialAccountItem[];
  draftFromStudio?: {
    title: string;
    caption: string;
    mediaUrl: string;
    mediaType: SocialMediaType;
  } | null;
  onClearStudioDraft: () => void;
  onRefresh: () => Promise<void>;
}

function getDefaultScheduleValue(): string {
  const d = new Date(Date.now() + 30 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function SocialSchedulerTab({
  posts,
  accounts,
  draftFromStudio,
  onClearStudioDraft,
  onRefresh,
}: Props) {
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [postFormat, setPostFormat] = useState<SocialPostFormat>('VIDEO');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [pendingFiles, setPendingFiles] = useState<{ file: File; previewUrl: string }[]>([]);
  const [linkUrl, setLinkUrl] = useState('');
  const [mediaType, setMediaType] = useState<SocialMediaType>('VIDEO');
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>([]);
  const [staggerMinutes, setStaggerMinutes] = useState<number>(5);
  const [publishMode, setPublishMode] = useState<'SCHEDULE' | 'NOW' | 'DRAFT'>('SCHEDULE');
  const [scheduledAt, setScheduledAt] = useState(getDefaultScheduleValue);
  const [ytTitle, setYtTitle] = useState('');
  const [ytPrivacyStatus, setYtPrivacyStatus] = useState<'public' | 'unlisted' | 'private'>('public');
  const [ytTagsInput, setYtTagsInput] = useState('');
  const [ytThumbnailUrl, setYtThumbnailUrl] = useState('');
  const [ytMadeForKids, setYtMadeForKids] = useState(false);

  const hasYouTubeSelected = selectedAccountIds.some(
    (id) => accounts.find((a) => a._id === id)?.platform === 'YOUTUBE',
  );

  const [uploading, setUploading] = useState(false);
  const [compressProgress, setCompressProgress] = useState<{
    percent: number;
    originalSizeMb: string;
    fileName: string;
  } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{
    percent: number;
    chunkIndex: number;
    totalChunks: number;
    fileName: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SocialPostItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [accountPlatformFilter, setAccountPlatformFilter] = useState<'ALL' | SocialPlatform>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [postPlatformFilter, setPostPlatformFilter] = useState<'ALL' | SocialPlatform>('ALL');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [publishJob, setPublishJob] = useState<{
    title: string;
    total: number;
    done: number;
    running: boolean;
    expanded: boolean;
    items: {
      accountId: string;
      label: string;
      handle?: string;
      platform: SocialPlatform;
      status: 'PENDING' | 'PUBLISHING' | 'SUCCESS' | 'FAILED';
      postUrl?: string;
      error?: string;
    }[];
  } | null>(null);

  useEffect(() => {
    if (!draftFromStudio) return;
    setTitle(draftFromStudio.title);
    setCaption(draftFromStudio.caption);
    setMediaUrl(draftFromStudio.mediaUrl);
    setMediaType(draftFromStudio.mediaType);
    onClearStudioDraft();
  }, [draftFromStudio, onClearStudioDraft]);

  const toggleAccount = (id: string) => {
    setSelectedAccountIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const visibleTargetAccounts =
    accountPlatformFilter === 'ALL'
      ? accounts
      : accounts.filter((a) => a.platform === accountPlatformFilter);

  const allVisibleSelected =
    visibleTargetAccounts.length > 0 &&
    visibleTargetAccounts.every((a) => selectedAccountIds.includes(a._id));

  const selectAllAccounts = () => {
    const visibleIds = visibleTargetAccounts.map((a) => a._id);
    if (allVisibleSelected) {
      setSelectedAccountIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedAccountIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  // Chọn file local: chỉ giữ tạm ở trình duyệt (KHÔNG upload lên Cloudinary ngay để tránh rác server)
  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (postFormat === 'CAROUSEL') {
      const nextEntries = files.slice(0, 10).map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
      }));
      setPendingFiles((prev) => [...prev, ...nextEntries].slice(0, 10));
      setMediaType('IMAGE');
      toast.success(`Đã chọn ${nextEntries.length} ảnh (chỉ đẩy lên Cloudinary khi bạn bấm Đăng / Lên lịch).`);
    } else {
      const file = files[0];
      const isVid = file.type.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(file.name);
      const maxBytes = isVid ? 500 * 1024 * 1024 : 15 * 1024 * 1024;
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      if (file.size > maxBytes) {
        toast.error(
          isVid
            ? `Video "${file.name}" (${sizeMb}MB) vượt quá giới hạn 500MB.`
            : `Ảnh "${file.name}" (${sizeMb}MB) vượt quá giới hạn 15MB.`,
        );
        e.target.value = '';
        return;
      }
      // Giải phóng preview cũ nếu có
      pendingFiles.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      const previewUrl = URL.createObjectURL(file);
      setPendingFiles([{ file, previewUrl }]);
      setMediaUrl('');
      setMediaUrls([]);
      setMediaType(isVid ? 'VIDEO' : 'IMAGE');
      toast.success(`Đã chọn tệp "${file.name}" (${sizeMb}MB — chỉ tải lên khi bấm Đăng / Lên lịch).`);
    }
    e.target.value = '';
  };

  const uploadFileDirectChunked = async (
    file: File,
    isVid: boolean,
  ): Promise<{ url: string; mediaType: SocialMediaType }> => {
    const sig = await apiFetch('/admin/marketing/upload-signature', {
      method: 'POST',
      body: JSON.stringify({
        resourceType: isVid ? 'video' : 'image',
        ...(isVid && file.type !== 'video/mp4' ? { format: 'mp4' } : {}),
      }),
    });

    const CHUNK_SIZE = 10 * 1024 * 1024; // 10MB mỗi mảnh (chuẩn CDN / Cloudinary)
    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
    const uniqueUploadId = `leorank-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const endpoint = `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`;

    let finalSecureUrl = '';

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const chunkBlob = file.slice(start, end);

      setUploadProgress({
        percent: Math.round((i / totalChunks) * 100),
        chunkIndex: i + 1,
        totalChunks,
        fileName: file.name,
      });

      let attempt = 0;
      let chunkResData: any = null;
      let lastErr: Error | null = null;

      while (attempt < 3) {
        attempt++;
        try {
          const fd = new FormData();
          fd.append('file', chunkBlob, file.name);
          fd.append('api_key', String(sig.apiKey));
          fd.append('timestamp', String(sig.timestamp));
          fd.append('signature', String(sig.signature));
          fd.append('folder', String(sig.folder));
          if (sig.format) fd.append('format', String(sig.format));

          const headers: Record<string, string> = {};
          if (totalChunks > 1) {
            headers['X-Unique-Upload-Id'] = uniqueUploadId;
            headers['Content-Range'] = `bytes ${start}-${end - 1}/${file.size}`;
          }

          const res = await fetch(endpoint, {
            method: 'POST',
            headers,
            body: fd,
          });
          const data = await res.json();
          if (!res.ok) {
            const cloudMsg = String(data?.error?.message || 'Upload phân mảnh thất bại');
            if (cloudMsg.toLowerCase().includes('file size too large')) {
              throw new Error(
                `Cloudinary từ chối tệp quá lớn (${(file.size / (1024 * 1024)).toFixed(1)}MB). Gói Cloudinary hiện tại giới hạn tối đa 100MB/video.`,
              );
            }
            throw new Error(cloudMsg);
          }
          chunkResData = data;
          lastErr = null;
          break;
        } catch (err: any) {
          lastErr = err instanceof Error ? err : new Error(String(err));
          if (lastErr.message.includes('Cloudinary từ chối') || attempt >= 3) {
            break;
          }
          await new Promise((r) => setTimeout(r, 800 * attempt));
        }
      }

      if (lastErr) throw lastErr;
      if (chunkResData?.secure_url) {
        finalSecureUrl = chunkResData.secure_url;
      }

      setUploadProgress({
        percent: Math.round(((i + 1) / totalChunks) * 100),
        chunkIndex: i + 1,
        totalChunks,
        fileName: file.name,
      });
    }

    if (!finalSecureUrl) {
      throw new Error('Không nhận được URL tệp sau khi ghép mảnh trên Cloudinary.');
    }

    return {
      url: finalSecureUrl,
      mediaType: isVid ? 'VIDEO' : 'IMAGE',
    };
  };

  const uploadPendingFilesToCloudinary = async (): Promise<{
    urls: string[];
    detectedType: SocialMediaType;
  }> => {
    if (pendingFiles.length === 0) {
      return {
        urls: postFormat === 'CAROUSEL' ? mediaUrls : mediaUrl.trim() ? [mediaUrl.trim()] : [],
        detectedType: mediaType,
      };
    }
    setUploading(true);
    setCompressProgress(null);
    setUploadProgress(null);
    try {
      const CLOUDINARY_SAFE_VIDEO_BYTES = 95 * 1024 * 1024;
      const uploadedUrls: string[] = [];
      let detectedType: SocialMediaType = mediaType;

      for (const item of pendingFiles) {
        let fileToUpload = item.file;
        const isVid =
          fileToUpload.type.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(fileToUpload.name);

        if (isVid && fileToUpload.size > CLOUDINARY_SAFE_VIDEO_BYTES) {
          const origMb = (fileToUpload.size / (1024 * 1024)).toFixed(1);
          setCompressProgress({
            percent: 0,
            originalSizeMb: origMb,
            fileName: fileToUpload.name,
          });
          toast.info(`Video ${origMb}MB vượt ngưỡng 95MB — đang tự động tối ưu trên trình duyệt...`);
          fileToUpload = await compressVideoForUpload(fileToUpload, (pct) => {
            setCompressProgress({
              percent: pct,
              originalSizeMb: origMb,
              fileName: item.file.name,
            });
          });
          setCompressProgress(null);
          const newMb = (fileToUpload.size / (1024 * 1024)).toFixed(1);
          toast.success(`Đã tối ưu xong (${origMb}MB ➔ ${newMb}MB)! Đang tải lên Cloud...`);
        }

        const uploaded = await uploadFileDirectChunked(fileToUpload, isVid);
        uploadedUrls.push(uploaded.url);
        detectedType = uploaded.mediaType;
      }
      const merged =
        postFormat === 'CAROUSEL'
          ? [...mediaUrls, ...uploadedUrls].slice(0, 10)
          : uploadedUrls;
      return { urls: merged, detectedType };
    } finally {
      setUploading(false);
      setCompressProgress(null);
      setUploadProgress(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !caption.trim()) {
      toast.error('Vui lòng nhập đầy đủ tiêu đề và nội dung bài đăng.');
      return;
    }
    if (selectedAccountIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 tài khoản / Fanpage để đăng bài.');
      return;
    }
    if (hasYouTubeSelected) {
      if (postFormat !== 'VIDEO' && postFormat !== 'REEL') {
        toast.error('Kênh YouTube chỉ hỗ trợ định dạng Video hoặc Reel / Shorts.');
        return;
      }
      if (pendingFiles.length === 0 && !mediaUrl.trim()) {
        toast.error('Vui lòng đính kèm tệp hoặc đường dẫn Video để đăng lên YouTube.');
        return;
      }
    }

    const youtubeOptionsPayload = hasYouTubeSelected
      ? {
          title: (ytTitle.trim() || title.trim()).slice(0, 100),
          privacyStatus: ytPrivacyStatus,
          tags: ytTagsInput
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 30),
          thumbnailUrl: ytThumbnailUrl.trim() || undefined,
          madeForKids: ytMadeForKids,
        }
      : undefined;

    setSubmitting(true);
    try {
      // Chỉ upload các file local lên Cloudinary đúng thời điểm bấm Đăng / Lên lịch
      const uploaded = await uploadPendingFilesToCloudinary();
      const resolvedUrls = uploaded.urls;
      const resolvedPrimaryUrl = resolvedUrls[0] || mediaUrl.trim();
      const resolvedMediaType: SocialMediaType =
        resolvedUrls.length > 0 || resolvedPrimaryUrl ? uploaded.detectedType : 'TEXT';

      if (publishMode === 'NOW') {
        const targetAccs = selectedAccountIds
          .map((id) => accounts.find((a) => a._id === id))
          .filter((a): a is SocialAccountItem => Boolean(a));

        setPublishJob({
          title: title.trim(),
          total: targetAccs.length,
          done: 0,
          running: true,
          expanded: true,
          items: targetAccs.map((a) => ({
            accountId: a._id,
            label: a.label,
            handle: a.handle,
            platform: a.platform,
            status: 'PENDING',
          })),
        });

        let okCount = 0;
        let failCount = 0;
        const baseTitle = title.trim();
        const baseCaption = caption.trim();
        const baseMediaUrl = resolvedPrimaryUrl;
        const baseMediaType = resolvedMediaType;

        for (let i = 0; i < targetAccs.length; i += 1) {
          const acc = targetAccs[i];
          setPublishJob((prev) =>
            prev
              ? {
                  ...prev,
                  items: prev.items.map((it) =>
                    it.accountId === acc._id ? { ...it, status: 'PUBLISHING' } : it,
                  ),
                }
              : prev,
          );

          try {
            const res = await apiFetch('/admin/marketing/posts', {
              method: 'POST',
              body: JSON.stringify({
                title: targetAccs.length > 1 ? `${baseTitle} [${acc.label}]` : baseTitle,
                caption: baseCaption,
                mediaUrl: baseMediaUrl,
                mediaUrls: postFormat === 'CAROUSEL' ? resolvedUrls : baseMediaUrl ? [baseMediaUrl] : [],
                mediaType: baseMediaType,
                postFormat,
                linkUrl: postFormat === 'LINK' ? linkUrl.trim() : undefined,
                youtubeOptions: acc.platform === 'YOUTUBE' ? youtubeOptionsPayload : undefined,
                targetAccountIds: [acc._id],
                staggerMinutes: 0,
                publishMode: 'NOW',
              }),
            });
            const r = res?.post?.results?.[0];
            const isOk = r ? r.status === 'SUCCESS' : res?.post?.status === 'PUBLISHED';
            if (isOk) okCount += 1;
            else failCount += 1;
            setPublishJob((prev) =>
              prev
                ? {
                    ...prev,
                    done: i + 1,
                    items: prev.items.map((it) =>
                      it.accountId === acc._id
                        ? {
                            ...it,
                            status: isOk ? 'SUCCESS' : 'FAILED',
                            postUrl: r?.postUrl,
                            error: r?.error,
                          }
                        : it,
                    ),
                  }
                : prev,
            );
          } catch (err: any) {
            failCount += 1;
            setPublishJob((prev) =>
              prev
                ? {
                    ...prev,
                    done: i + 1,
                    items: prev.items.map((it) =>
                      it.accountId === acc._id
                        ? { ...it, status: 'FAILED', error: err?.message || 'Lỗi kết nối API' }
                        : it,
                    ),
                  }
                : prev,
            );
          }
        }

        setPublishJob((prev) => (prev ? { ...prev, running: false } : prev));
        if (failCount === 0) {
          toast.success(`Đã đăng thành công ${okCount}/${targetAccs.length} kênh!`);
        } else {
          toast.warning(`Hoàn tất: ${okCount} kênh thành công, ${failCount} kênh lỗi.`);
        }
        setTitle('');
        setCaption('');
        setMediaUrl('');
        setMediaUrls([]);
        pendingFiles.forEach((p) => URL.revokeObjectURL(p.previewUrl));
        setPendingFiles([]);
        setLinkUrl('');
        setYtTitle('');
        setYtTagsInput('');
        setYtThumbnailUrl('');
        setYtMadeForKids(false);
        setSelectedAccountIds([]);
        await onRefresh();
        return;
      }

      const payload: Record<string, any> = {
        title: title.trim(),
        caption: caption.trim(),
        mediaUrl: resolvedPrimaryUrl,
        mediaUrls: postFormat === 'CAROUSEL' ? resolvedUrls : resolvedPrimaryUrl ? [resolvedPrimaryUrl] : [],
        mediaType: resolvedMediaType,
        postFormat,
        linkUrl: postFormat === 'LINK' ? linkUrl.trim() : undefined,
        youtubeOptions: youtubeOptionsPayload,
        targetAccountIds: selectedAccountIds,
        staggerMinutes: publishMode === 'SCHEDULE' && selectedAccountIds.length > 1 ? staggerMinutes : 0,
        publishMode,
      };
      if (publishMode === 'SCHEDULE') {
        payload.scheduledAt = new Date(scheduledAt).toISOString();
      }

      const res = await apiFetch('/admin/marketing/posts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      toast.success(
        res?.staggeredCount > 1
          ? `Đã tạo ${res.staggeredCount} lịch đăng rải cách nhau ${staggerMinutes} phút để chống bóp tương tác!`
          : publishMode === 'SCHEDULE'
          ? 'Đã lên lịch đăng tự động thành công!'
          : 'Đã lưu bản nháp thành công!',
      );
      setTitle('');
      setCaption('');
      setMediaUrl('');
      setMediaUrls([]);
      pendingFiles.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setPendingFiles([]);
      setLinkUrl('');
      setSelectedAccountIds([]);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tạo bài đăng.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishNow = async (postId: string) => {
    setPublishingId(postId);
    try {
      await apiFetch(`/admin/marketing/posts/${postId}/publish`, {
        method: 'POST',
      });
      toast.success('Đã xử lý đăng bài. Kiểm tra kết quả từng nền tảng bên dưới.');
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi đăng bài.');
    } finally {
      setPublishingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/admin/marketing/posts/${deleteTarget._id}`, {
        method: 'DELETE',
      });
      toast.success('Đã xóa bài đăng khỏi lịch.');
      setDeleteTarget(null);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa bài đăng.');
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (filteredPosts.length === 0) return;
    setBulkDeleting(true);
    try {
      const res = await apiFetch('/admin/marketing/posts/bulk-delete', {
        method: 'POST',
        body: JSON.stringify({ ids: filteredPosts.map((p) => p._id) }),
      });
      toast.success(res?.message || `Đã xóa ${filteredPosts.length} bài đăng khỏi danh sách.`);
      setConfirmBulkDelete(false);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa hàng loạt bài đăng.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const getPostTimestamp = (p: SocialPostItem) => {
    const raw = p.scheduledAt || p.publishedAt || p.createdAt;
    const ms = raw ? new Date(raw).getTime() : 0;
    return Number.isFinite(ms) ? ms : 0;
  };

  const postHasPlatform = (p: SocialPostItem, plat: SocialPlatform) =>
    (Array.isArray(p.platforms) && p.platforms.includes(plat)) ||
    (Array.isArray(p.results) && p.results.some((r) => r.platform === plat)) ||
    (Array.isArray(p.targetAccountIds) &&
      p.targetAccountIds.some((id) => accounts.find((a) => a._id === id)?.platform === plat));

  const statusFilteredPosts =
    statusFilter === 'ALL' ? [...posts] : posts.filter((p) => p.status === statusFilter);

  const filteredPosts = (
    postPlatformFilter === 'ALL'
      ? statusFilteredPosts
      : statusFilteredPosts.filter((p) => postHasPlatform(p, postPlatformFilter))
  ).sort((a, b) => {
    const diff = getPostTimestamp(a) - getPostTimestamp(b);
    return sortOrder === 'asc' ? diff : -diff;
  });

  const statusMeta: Record<string, { label: string; cls: string }> = {
    DRAFT: { label: 'Bản nháp', cls: 'bg-zinc-800 text-zinc-300 border-zinc-700' },
    SCHEDULED: { label: 'Đã hẹn lịch', cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' },
    PUBLISHING: { label: 'Đang đăng...', cls: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
    PUBLISHED: { label: 'Đã đăng đủ', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
    PARTIAL: { label: 'Đăng 1 phần', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
    FAILED: { label: 'Thất bại', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  };

  return (
    <div className="space-y-5 min-w-0">
      {/* TOP: COMPACT 2-COLUMN COMPOSE & SCHEDULE FORM */}
      <form
        onSubmit={handleSubmit}
        autoComplete="off"
        className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800/80">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Soạn &amp; Lên Lịch Đăng Bài</span>
          </h3>
          <span className="text-[11px] font-semibold text-cyan-400">
            {POST_FORMAT_OPTIONS.find((f) => f.id === postFormat)?.hint}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* LEFT HALF: TITLE, CAPTION, FORMAT & MEDIA */}
          <div className="lg:col-span-6 space-y-3.5 min-w-0">
        <div>
          <label htmlFor="marketing-post-title" className="block text-xs font-semibold text-zinc-400 mb-1">
            Tiêu đề chiến dịch
          </label>
          <input
            id="marketing-post-title"
            name="postTitle"
            type="text"
            autoComplete="off"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Promo LEORANK GG 35s — Leo Rank An Toàn"
            className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label htmlFor="marketing-post-caption" className="text-xs font-semibold text-zinc-400">
              Nội dung Caption &amp; Hashtag
            </label>
            <span className="text-[11px] text-zinc-500 whitespace-nowrap shrink-0">{caption.length} ký tự</span>
          </div>
          <textarea
            id="marketing-post-caption"
            name="postCaption"
            rows={5}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Nhập nội dung bài đăng, link https://www.leorankgg.vn và hashtag..."
            className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none resize-y"
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {HASHTAG_PACKS.map((pack) => (
              <button
                key={pack.label}
                type="button"
                onClick={() =>
                  setCaption((prev) => (prev ? `${prev.trim()}\n${pack.tags}` : pack.tags))
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-semibold text-cyan-300 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Hash className="w-3 h-3 shrink-0" /> {pack.label}
              </button>
            ))}
          </div>
        </div>

        {/* Post Format Selector (Text, Image, Carousel, Video, Reel, Story, Link) */}
        <div className="space-y-2 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-400">Chọn định dạng bài đăng</span>
            <span className="text-[10px] font-semibold text-cyan-400 truncate">
              {POST_FORMAT_OPTIONS.find((f) => f.id === postFormat)?.hint}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {POST_FORMAT_OPTIONS.map((fmt) => {
              const active = postFormat === fmt.id;
              const IconComp =
                fmt.id === 'TEXT'
                  ? Type
                  : fmt.id === 'IMAGE'
                  ? ImageIcon
                  : fmt.id === 'CAROUSEL'
                  ? Images
                  : fmt.id === 'VIDEO'
                  ? Video
                  : fmt.id === 'REEL'
                  ? Clapperboard
                  : fmt.id === 'STORY'
                  ? Clock
                  : Link2;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => {
                    setPostFormat(fmt.id);
                    if (fmt.id === 'VIDEO' || fmt.id === 'REEL') setMediaType('VIDEO');
                    else if (fmt.id === 'IMAGE' || fmt.id === 'CAROUSEL' || fmt.id === 'STORY')
                      setMediaType('IMAGE');
                    else setMediaType('TEXT');
                  }}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition cursor-pointer min-w-0 ${
                    active
                      ? 'bg-blue-500/15 border-blue-500 text-white shadow-sm shadow-blue-500/20'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <IconComp
                      className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-blue-400' : 'text-zinc-500'}`}
                    />
                    <span className="text-xs font-bold truncate">{fmt.label}</span>
                  </span>
                  {active && <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Link URL Input (only for LINK format) */}
        {postFormat === 'LINK' && (
          <div>
            <label htmlFor="marketing-link-url" className="block text-xs font-semibold text-zinc-400 mb-1.5">
              Đường dẫn liên kết (URL chia sẻ)
            </label>
            <input
              id="marketing-link-url"
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://www.leorankgg.vn/services/valorant"
              className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
            />
          </div>
        )}

        {/* Media Upload / URL (hidden for pure TEXT / LINK) */}
        {postFormat !== 'TEXT' && postFormat !== 'LINK' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="marketing-media-url" className="text-xs font-semibold text-zinc-400 min-w-0 truncate">
              {postFormat === 'CAROUSEL'
                ? `Album / Carousel (${mediaUrls.length + pendingFiles.length}/10 ảnh)`
                : postFormat === 'IMAGE' || postFormat === 'STORY'
                ? 'Hình ảnh đính kèm (.jpg / .png)'
                : 'Video (.mp4, .mov, .webm) đính kèm'}
            </label>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0">
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>
                {uploading
                  ? 'Đang tải...'
                  : postFormat === 'CAROUSEL'
                  ? 'Thêm nhiều ảnh'
                  : 'Tải file lên'}
              </span>
              <input
                id="marketing-media-file"
                name="mediaFile"
                type="file"
                multiple={postFormat === 'CAROUSEL'}
                accept={
                  postFormat === 'CAROUSEL' || postFormat === 'IMAGE'
                    ? 'image/*'
                    : 'video/mp4,video/quicktime,video/webm,.mov,.mp4,.webm,image/*'
                }
                onChange={handleUploadFile}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>
          {postFormat === 'CAROUSEL' && (mediaUrls.length > 0 || pendingFiles.length > 0) && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
              {mediaUrls.map((u, idx) => (
                <div
                  key={`url-${u}-${idx}`}
                  className="relative aspect-square rounded-lg overflow-hidden border border-zinc-800 bg-zinc-950"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt={`Ảnh ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setMediaUrls((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Xóa ảnh khỏi album"
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 text-rose-400 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {pendingFiles.map((item, idx) => (
                <div
                  key={`pending-${item.previewUrl}`}
                  className="relative aspect-square rounded-lg overflow-hidden border border-cyan-500/40 bg-zinc-950"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.previewUrl} alt={item.file.name} className="w-full h-full object-cover" />
                  <span className="absolute bottom-1 left-1 px-1 py-0.5 rounded bg-black/75 text-[9px] font-bold text-cyan-300">
                    Chờ đăng
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(item.previewUrl);
                      setPendingFiles((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    aria-label="Xóa ảnh chờ tải"
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 text-rose-400 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
          {postFormat !== 'CAROUSEL' && pendingFiles[0] && (
            <div className="rounded-xl overflow-hidden border border-cyan-500/40 bg-cyan-950/20 p-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {mediaType === 'VIDEO' ? (
                  <Film className="w-4 h-4 text-cyan-400 shrink-0" />
                ) : (
                  <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span className="text-xs text-cyan-200 truncate">
                  {pendingFiles[0].file.name} <span className="text-zinc-400">(chưa tải lên server)</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  pendingFiles.forEach((p) => URL.revokeObjectURL(p.previewUrl));
                  setPendingFiles([]);
                }}
                className="text-xs font-bold text-rose-400 hover:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Gỡ tệp
              </button>
            </div>
          )}
          <input
            id="marketing-media-url"
            name="mediaUrl"
            type="url"
            autoComplete="off"
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            placeholder="Hoặc dán URL Cloudinary (.mp4 / .jpg)..."
            className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
          />
          {mediaUrl && postFormat !== 'CAROUSEL' && (
            <div className="rounded-xl overflow-hidden border border-zinc-800 bg-black/60 p-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {mediaType === 'VIDEO' ? (
                  <Film className="w-4 h-4 text-cyan-400 shrink-0" />
                ) : (
                  <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span className="text-xs text-zinc-300 truncate">{mediaUrl}</span>
              </div>
              <button
                type="button"
                onClick={() => setMediaUrl('')}
                className="text-xs font-bold text-rose-400 hover:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Gỡ tệp
              </button>
            </div>
          )}
        </div>
        )}
          </div>

          {/* RIGHT HALF: TARGET CHANNELS, SCHEDULE & SUBMIT */}
          <div className="lg:col-span-6 space-y-3.5 min-w-0">
        {/* Multi-Account Selection with Platform Filter */}
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-400">
              Chọn Fanpage / Tài khoản đích ({selectedAccountIds.length}/{accounts.length})
            </span>
            {visibleTargetAccounts.length > 0 && (
              <div className="flex items-center gap-2">
                {selectedAccountIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedAccountIds([])}
                    className="text-[11px] font-semibold text-zinc-400 hover:text-rose-300 cursor-pointer whitespace-nowrap"
                  >
                    Bỏ hết
                  </button>
                )}
                <button
                  type="button"
                  onClick={selectAllAccounts}
                  className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer whitespace-nowrap"
                >
                  {allVisibleSelected
                    ? `Bỏ chọn (${visibleTargetAccounts.length})`
                    : `Chọn tất cả (${visibleTargetAccounts.length})`}
                </button>
              </div>
            )}
          </div>

          {accounts.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible">
              <button
                type="button"
                onClick={() => setAccountPlatformFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer transition ${
                  accountPlatformFilter === 'ALL'
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                }`}
              >
                Tất cả ({accounts.length})
              </button>
              {(['FACEBOOK', 'INSTAGRAM', 'THREADS', 'TIKTOK', 'YOUTUBE', 'X'] as SocialPlatform[]).map(
                (plat) => {
                  const platAccs = accounts.filter((a) => a.platform === plat);
                  const cnt = platAccs.length;
                  if (cnt === 0) return null;
                  const active = accountPlatformFilter === plat;
                  const allPlatSelected = platAccs.every((a) => selectedAccountIds.includes(a._id));
                  return (
                    <button
                      key={plat}
                      type="button"
                      title="Click để lọc • Giữ Cmd (⌘) hoặc Ctrl + Click để chọn/bỏ chọn nhanh toàn bộ nền tảng này"
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey) {
                          const platIds = platAccs.map((a) => a._id);
                          setSelectedAccountIds((prev) =>
                            allPlatSelected
                              ? prev.filter((id) => !platIds.includes(id))
                              : Array.from(new Set([...prev, ...platIds])),
                          );
                          return;
                        }
                        setAccountPlatformFilter(plat);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer transition ${
                        active
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                          : allPlatSelected
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                      }`}
                    >
                      <SocialPlatformIcon platform={plat} className="w-3 h-3" />
                      <span>
                        {plat} ({cnt})
                      </span>
                    </button>
                  );
                },
              )}
            </div>
          )}
          {accounts.length > 0 && (
            <p className="hidden sm:block text-[10px] text-zinc-500">
              Mẹo: Giữ <kbd className="px-1 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">⌘</kbd> /{' '}
              <kbd className="px-1 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">Ctrl</kbd> + Click vào tên nền tảng để chọn hoặc bỏ chọn nhanh toàn bộ kênh của nền tảng đó.
            </p>
          )}

          {accounts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/60 p-3 text-xs text-zinc-400">
              Chưa có tài khoản nào. Hãy sang tab <strong className="text-cyan-300">Kết Nối Kênh</strong> để thêm Fanpage Facebook, TikTok, X, Threads hoặc Instagram.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto overscroll-contain pr-1">
              {visibleTargetAccounts.map((acc) => {
                const selected = selectedAccountIds.includes(acc._id);
                return (
                  <button
                    key={acc._id}
                    type="button"
                    onClick={() => toggleAccount(acc._id)}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left transition cursor-pointer min-w-0 ${
                      selected
                        ? 'bg-cyan-500/15 border-cyan-500/50 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <SocialPlatformIcon platform={acc.platform} className="w-3.5 h-3.5" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">{acc.label}</p>
                        <p className="text-[10px] text-zinc-500 truncate">
                          {acc.handle ? acc.handle : acc.groupTag || 'Chung'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        acc.lastTestOk === false ? 'bg-rose-400' : 'bg-emerald-400'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {hasYouTubeSelected && (
          <div className="rounded-xl bg-red-950/20 border border-red-500/25 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <SocialPlatformIcon platform="YOUTUBE" className="w-4 h-4" />
                <span className="text-xs font-bold text-red-200">
                  Cấu hình riêng cho YouTube / Shorts
                </span>
              </div>
              <span className="text-[11px] text-zinc-400 whitespace-nowrap">
                Chỉ hỗ trợ Video
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="min-w-0">
                <label htmlFor="yt-video-title" className="block text-[11px] font-semibold text-zinc-400 mb-1">
                  Tiêu đề YouTube (tối đa 100 ký tự)
                </label>
                <input
                  id="yt-video-title"
                  type="text"
                  maxLength={100}
                  value={ytTitle}
                  onChange={(e) => setYtTitle(e.target.value)}
                  placeholder={title.trim() || 'Mặc định lấy theo tiêu đề bài đăng'}
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white placeholder-zinc-600 focus:border-red-500 outline-none"
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="yt-privacy" className="block text-[11px] font-semibold text-zinc-400 mb-1">
                  Chế độ hiển thị
                </label>
                <select
                  id="yt-privacy"
                  value={ytPrivacyStatus}
                  onChange={(e) =>
                    setYtPrivacyStatus(e.target.value as 'public' | 'unlisted' | 'private')
                  }
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white focus:border-red-500 outline-none"
                >
                  <option value="public">Công khai (Public)</option>
                  <option value="unlisted">Không công khai (Unlisted)</option>
                  <option value="private">Riêng tư (Private)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="min-w-0">
                <label htmlFor="yt-tags" className="block text-[11px] font-semibold text-zinc-400 mb-1">
                  Tags từ khóa (cách nhau dấu phẩy)
                </label>
                <input
                  id="yt-tags"
                  type="text"
                  value={ytTagsInput}
                  onChange={(e) => setYtTagsInput(e.target.value)}
                  placeholder="leorank, valorant, shorts"
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white placeholder-zinc-600 focus:border-red-500 outline-none"
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="yt-thumb-url" className="block text-[11px] font-semibold text-zinc-400 mb-1">
                  Link ảnh bìa Thumbnail (tùy chọn)
                </label>
                <input
                  id="yt-thumb-url"
                  type="url"
                  value={ytThumbnailUrl}
                  onChange={(e) => setYtThumbnailUrl(e.target.value)}
                  placeholder="https://... (cần kênh đã xác minh SĐT)"
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white placeholder-zinc-600 focus:border-red-500 outline-none"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={ytMadeForKids}
                onChange={(e) => setYtMadeForKids(e.target.checked)}
                className="rounded border-zinc-700 bg-zinc-950 text-red-500 focus:ring-red-500"
              />
              <span>Nội dung dành cho trẻ em (Made for Kids)</span>
            </label>
          </div>
        )}

        {/* Publish Mode & Date */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'SCHEDULE', label: 'Hẹn giờ' },
                { id: 'NOW', label: 'Đăng ngay' },
                { id: 'DRAFT', label: 'Lưu nháp' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPublishMode(m.id)}
                className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                  publishMode === m.id
                    ? 'bg-blue-600 text-white border-blue-500'
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {publishMode === 'SCHEDULE' && (
            <div className="space-y-2.5">
              <div>
                <label htmlFor="marketing-schedule-time" className="block text-xs font-semibold text-zinc-400 mb-1">
                  Thời gian bắt đầu tự động đăng (GMT+7)
                </label>
                <input
                  id="marketing-schedule-time"
                  name="scheduledAt"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full min-w-0 [color-scheme:dark] rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-cyan-500 outline-none"
                />
              </div>

              {selectedAccountIds.length > 1 && (
                <div>
                  <span className="block text-xs font-semibold text-zinc-400 mb-1.5">
                    Chống bóp tương tác (rải lịch giữa {selectedAccountIds.length} tài khoản)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {[
                      { val: 0, label: 'Cùng lúc' },
                      { val: 5, label: 'Cách 5p' },
                      { val: 10, label: 'Cách 10p' },
                      { val: 15, label: 'Cách 15p' },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setStaggerMinutes(opt.val)}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                          staggerMinutes === opt.val
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                            : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {compressProgress && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-amber-200 truncate">
                Đang nén video ({compressProgress.originalSizeMb}MB ➔ &lt;95MB): {compressProgress.fileName}
              </span>
              <span className="font-mono font-bold text-amber-300 shrink-0">
                {compressProgress.percent}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300"
                style={{ width: `${compressProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        {uploadProgress && (
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-cyan-200 truncate">
                Đang tải phân mảnh: {uploadProgress.fileName}
              </span>
              <span className="font-mono font-bold text-cyan-300 shrink-0">
                {uploadProgress.percent}% ({uploadProgress.chunkIndex}/{uploadProgress.totalChunks} mảnh)
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300"
                style={{ width: `${uploadProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || uploading}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-sm shadow-lg shadow-cyan-500/20 transition disabled:opacity-50 cursor-pointer"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>
            {publishMode === 'NOW'
              ? `Đăng Bài Ngay${selectedAccountIds.length > 0 ? ` (${selectedAccountIds.length} kênh)` : ''}`
              : publishMode === 'SCHEDULE'
              ? `Lên Lịch Tự Động${selectedAccountIds.length > 0 ? ` (${selectedAccountIds.length} kênh)` : ''}`
              : 'Lưu Bản Nháp'}
          </span>
        </button>
          </div>
        </div>
      </form>

      {/* BOTTOM: FULL-WIDTH SCHEDULED & PUBLISHED QUEUE */}
      <div className="min-w-0 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar pb-0.5">
            {[
              { id: 'ALL', label: `Tất cả (${posts.length})` },
              { id: 'SCHEDULED', label: 'Đã hẹn lịch' },
              { id: 'PUBLISHED', label: 'Đã đăng' },
              { id: 'FAILED', label: 'Lỗi' },
              { id: 'DRAFT', label: 'Nháp' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer transition ${
                  statusFilter === tab.id
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden lg:inline-flex items-center rounded-xl bg-zinc-900 border border-zinc-800 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Xem dạng lưới"
                title="Xem dạng lưới (2 cột)"
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="Xem dạng danh sách"
                title="Xem dạng danh sách (List)"
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              aria-label="Đổi thứ tự sắp xếp theo thời gian"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{sortOrder === 'asc' ? 'Tăng dần' : 'Giảm dần'}</span>
            </button>
            {filteredPosts.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(true)}
                aria-label="Xóa tất cả bài đăng đang hiển thị"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Xóa tất cả ({filteredPosts.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onRefresh()}
              aria-label="Làm mới danh sách bài đăng"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
          </div>
        </div>

        {/* Bộ lọc theo Nền tảng Mạng xã hội */}
        {posts.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible">
            <span className="text-[11px] font-semibold text-zinc-500 mr-0.5 whitespace-nowrap shrink-0">
              Nền tảng:
            </span>
            <button
              type="button"
              onClick={() => setPostPlatformFilter('ALL')}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer transition ${
                postPlatformFilter === 'ALL'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : 'bg-zinc-900/80 text-zinc-400 border-zinc-800 hover:text-white'
              }`}
            >
              Tất cả ({statusFilteredPosts.length})
            </button>
            {(
              [
                { id: 'FACEBOOK', label: 'Facebook' },
                { id: 'YOUTUBE', label: 'YouTube' },
                { id: 'TIKTOK', label: 'TikTok' },
                { id: 'INSTAGRAM', label: 'Instagram' },
                { id: 'THREADS', label: 'Threads' },
                { id: 'X', label: 'X' },
              ] as { id: SocialPlatform; label: string }[]
            ).map(({ id: plat, label }) => {
              const cnt = statusFilteredPosts.filter((p) => postHasPlatform(p, plat)).length;
              if (cnt === 0 && postPlatformFilter !== plat) return null;
              const active = postPlatformFilter === plat;
              return (
                <button
                  key={plat}
                  type="button"
                  onClick={() => setPostPlatformFilter(active ? 'ALL' : plat)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer transition ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'bg-zinc-900/80 text-zinc-400 border-zinc-800 hover:text-white'
                  }`}
                >
                  <SocialPlatformIcon platform={plat} className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {label} ({cnt})
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {filteredPosts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-8 sm:p-10 text-center">
            <FileText className="w-10 h-10 text-zinc-600 mx-auto mb-2.5" />
            <p className="text-sm font-bold text-white mb-1">Chưa có bài đăng nào trong mục này</p>
            <p className="text-xs text-zinc-500">
              Tạo video ở tab Video Studio hoặc soạn bài trong khung soạn thảo để lên lịch tự động đăng đa kênh.
            </p>
          </div>
        ) : (
          <div
            className={
              viewMode === 'list'
                ? 'grid grid-cols-1 gap-2.5'
                : 'grid grid-cols-1 lg:grid-cols-2 gap-3.5'
            }
          >
            {filteredPosts.map((post) => {
              const badge = statusMeta[post.status] || statusMeta.DRAFT;
              const matchedAccounts = (post.targetAccountIds || [])
                .map((id) => accounts.find((a) => a._id === id))
                .filter((a): a is SocialAccountItem => Boolean(a));
              const primaryAcc = matchedAccounts[0];
              const accountSummary = primaryAcc
                ? [
                    primaryAcc.label,
                    primaryAcc.handle ? primaryAcc.handle : null,
                  ]
                    .filter(Boolean)
                    .join(' • ') +
                  (matchedAccounts.length > 1 ? ` (+${matchedAccounts.length - 1})` : '')
                : '';
              const timeStr = post.scheduledAt
                ? new Date(post.scheduledAt).toLocaleString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })
                : '';
              return (
                <div
                  key={post._id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        {(accountSummary || timeStr) && (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 min-w-0 flex-wrap">
                            <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
                            {accountSummary && (
                              <span className="font-semibold text-zinc-200 truncate max-w-[240px]">
                                {accountSummary}
                              </span>
                            )}
                            {accountSummary && timeStr && (
                              <span className="text-zinc-600">|</span>
                            )}
                            {timeStr && <span className="whitespace-nowrap">{timeStr}</span>}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-white break-words">
                        {post.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {post.status !== 'PUBLISHED' && (
                        <button
                          type="button"
                          onClick={() => handlePublishNow(post._id)}
                          disabled={publishingId === post._id}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          {publishingId === post._id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>{post.status === 'FAILED' || post.status === 'PARTIAL' ? 'Thử lại' : 'Đăng ngay'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(post)}
                        aria-label="Xóa bài đăng"
                        className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-400 whitespace-pre-line line-clamp-3">
                    {post.caption}
                  </p>

                  {/* Target Accounts / Platforms & Results */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {post.results && post.results.length > 0
                      ? post.results.map((res, rIdx) => (
                          <div
                            key={`${res.platform}-${res.accountId || rIdx}`}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                              res.status === 'SUCCESS'
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                            }`}
                            title={res.error || ''}
                          >
                            {res.status === 'SUCCESS' ? (
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                            )}
                            <SocialPlatformIcon platform={res.platform} className="w-3.5 h-3.5" />
                            <span>{res.accountLabel || res.platform}</span>
                            {res.postUrl && (
                              <a
                                href={res.postUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-cyan-400 hover:text-cyan-300"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        ))
                      : post.platforms.map((pf) => (
                          <div
                            key={pf}
                            title={pf}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border bg-zinc-950 border-zinc-800 text-zinc-300"
                          >
                            <SocialPlatformIcon platform={pf} className="w-3.5 h-3.5" />
                          </div>
                        ))}
                  </div>

                  {post.results?.some((r) => r.status === 'FAILED' && r.error) && (
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-2.5 space-y-1">
                      {post.results
                        .filter((r) => r.status === 'FAILED' && r.error)
                        .map((r) => (
                          <p key={r.platform} className="text-[11px] text-rose-300">
                            <strong>{r.platform}:</strong> {r.error}
                          </p>
                        ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Xóa bài đăng khỏi lịch?"
        description={`Bạn có chắc muốn xóa bài "${deleteTarget?.title || ''}"? Thao tác này xóa bản ghi trong lịch LeoRank (không xóa bài đã đăng trên mạng xã hội) và tự dọn file trên Cloudinary nếu không còn dùng.`}
        confirmText="Xóa bài đăng"
        variant="danger"
        isLoading={deleting}
      />

      <ConfirmModal
        isOpen={confirmBulkDelete}
        onClose={() => setConfirmBulkDelete(false)}
        onConfirm={handleConfirmBulkDelete}
        title={`Xóa tất cả ${filteredPosts.length} bài đăng?`}
        description="Thao tác này sẽ xóa toàn bộ các bài đang hiển thị theo bộ lọc hiện tại khỏi lịch LeoRank và tự dọn video/ảnh tương ứng trên Cloudinary (các bài đã đăng lên mạng xã hội vẫn giữ nguyên)."
        confirmText={`Xóa ${filteredPosts.length} bài`}
        variant="danger"
        isLoading={bulkDeleting}
      />

      {/* Floating Bottom-Right Live Publish Progress Drawer */}
      {publishJob &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed bottom-4 right-4 z-[90] w-[min(380px,calc(100vw-2rem))] rounded-2xl border border-zinc-700/80 bg-zinc-950/95 backdrop-blur-xl shadow-2xl shadow-black/70 overflow-hidden">
            {/* Header */}
            <div className="px-3.5 py-2.5 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {publishJob.running ? (
                  <Loader2 className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white truncate">
                    {publishJob.running
                      ? `Đang đăng đa kênh (${publishJob.done}/${publishJob.total})`
                      : `Hoàn tất đăng bài (${publishJob.done}/${publishJob.total})`}
                  </p>
                  <p className="text-[10px] text-zinc-400 truncate">{publishJob.title}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-[11px] font-mono font-bold text-cyan-300 tabular-nums mr-1">
                  {Math.round((publishJob.done / Math.max(1, publishJob.total)) * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPublishJob((prev) => (prev ? { ...prev, expanded: !prev.expanded } : prev))
                  }
                  aria-label="Mở rộng hoặc thu gọn tiến trình"
                  className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {publishJob.expanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </button>
                {!publishJob.running && (
                  <button
                    type="button"
                    onClick={() => setPublishJob(null)}
                    aria-label="Đóng tiến trình"
                    className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="h-1.5 w-full bg-zinc-900">
              <div
                className={`h-full transition-all duration-300 ${
                  publishJob.running
                    ? 'bg-gradient-to-r from-blue-500 via-cyan-400 to-teal-400'
                    : 'bg-emerald-500'
                }`}
                style={{
                  width: `${Math.round((publishJob.done / Math.max(1, publishJob.total)) * 100)}%`,
                }}
              />
            </div>

            {/* Expandable Channel Status List */}
            {publishJob.expanded && (
              <div className="max-h-60 overflow-y-auto overscroll-contain divide-y divide-zinc-800/70">
                {publishJob.items.map((item) => (
                  <div
                    key={item.accountId}
                    className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <SocialPlatformIcon platform={item.platform} className="w-3.5 h-3.5" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-zinc-200 truncate">
                          {item.label}
                          {item.handle ? (
                            <span className="font-normal text-zinc-400"> • {item.handle}</span>
                          ) : null}
                        </p>
                        {item.error && (
                          <p className="text-[10px] text-rose-400 truncate" title={item.error}>
                            {item.error}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1.5">
                      {item.status === 'PENDING' && (
                        <span className="text-[10px] text-zinc-500 font-semibold">Đang chờ</span>
                      )}
                      {item.status === 'PUBLISHING' && (
                        <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                      )}
                      {item.status === 'SUCCESS' && (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          {item.postUrl && (
                            <a
                              href={item.postUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-cyan-400 hover:text-cyan-300"
                              aria-label="Mở bài đã đăng"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </>
                      )}
                      {item.status === 'FAILED' && (
                        <XCircle className="w-3.5 h-3.5 text-rose-400" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
