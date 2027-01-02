'use client';

import { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  FileText,
  Image as ImageIcon,
  X,
  Tag,
  Search,
  ExternalLink,
  Eye,
  Sparkles,
  Bot,
  RefreshCw,
  CheckCircle2,
  Clock,
  Globe,
  ShieldCheck,
  Wand2,
  Share2,
  Copy,
  Check,
  CheckSquare,
  Square,
  Archive,
  EyeOff,
} from 'lucide-react';
import QuillEditor from '@/components/QuillEditor';
import ConfirmModal from '@/components/ui/confirm-modal';
import { apiFetch } from '@/lib/api';

interface Blog {
  _id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  thumbnail: string;
  isPublished: boolean;
  tags: string[];
  views?: number;
  sourceUrl?: string;
  sourceName?: string;
  isAiGenerated?: boolean;
  createdAt: string;
  author?: { username: string };
}

interface TrendingTopic {
  title: string;
  link: string;
  source: string;
  pubDate: string;
  gameTag: string;
  thumbnail: string;
}

interface AiBlogAutoConfig {
  enabled: boolean;
  autoPublish: boolean;
  maxPostsPerDay: number;
  topics: string[];
  lastRunAt?: string | null;
  lastGeneratedTitle?: string | null;
}

const PRESET_THUMBNAILS = [
  { label: 'LMHT', url: '/images/games/lol-card.jpg' },
  { label: 'Valorant', url: '/images/games/val-card.jpg' },
  { label: 'Liên Quân', url: '/images/games/aov-card.jpg' },
  { label: 'ĐTCL / TFT', url: '/images/games/tft-card.jpg' },
  { label: 'Tốc Chiến', url: '/images/games/wildrift-card.jpg' },
  { label: 'CS2', url: '/images/games/cs2-card.jpg' },
];

const QUICK_TAGS = [
  'Liên Minh Huyền Thoại',
  'Valorant',
  'Liên Quân Mobile',
  'ĐTCL / TFT',
  'Tốc Chiến',
  'CS2',
  'Cẩm nang Meta',
  'Tin tức Esports',
  'Leo Rank',
];

export default function AdminBlogsPage() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');

  // Create / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteBlogId, setDeleteBlogId] = useState<string | null>(null);
  const [isDeletingBlog, setIsDeletingBlog] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    content: '',
    excerpt: '',
    thumbnail: '',
    isPublished: true,
    tags: '',
  });

  // AI Research & Auto-Publish Studio
  const [aiConfig, setAiConfig] = useState<AiBlogAutoConfig>({
    enabled: false,
    autoPublish: true,
    maxPostsPerDay: 1,
    topics: [],
  });
  const [savingAiConfig, setSavingAiConfig] = useState(false);
  const [trendingTopics, setTrendingTopics] = useState<TrendingTopic[]>([]);
  const [trendingKeywords, setTrendingKeywords] = useState<string[]>([]);
  const [researchKeyword, setResearchKeyword] = useState('');
  const [researching, setResearching] = useState(false);
  const [generatingTopic, setGeneratingTopic] = useState<string | null>(null);
  const [replace10ModalOpen, setReplace10ModalOpen] = useState(false);
  const [replacing10, setReplacing10] = useState(false);

  // Tinh Tế / Community Share Modal
  const [shareBlog, setShareBlog] = useState<Blog | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  // Bulk Select & Auto-Archive AI Old Blogs
  const [selectedBlogIds, setSelectedBlogIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<'PUBLISH' | 'UNPUBLISH' | 'DELETE' | null>(null);
  const [isProcessingBulk, setIsProcessingBulk] = useState(false);
  const [isArchivingOldAi, setIsArchivingOldAi] = useState(false);

  const buildTinhteShareText = (blog: Blog) => {
    const plainContent = (blog.content || '')
      .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '\n\n▸ $1\n')
      .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '\n• $1\n')
      .replace(/<li[^>]*>(.*?)<\/li>/gi, '  - $1\n')
      .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    const mainGame = (blog.tags && blog.tags[0]) || 'Gaming';
    const articleUrl = `https://www.leorankgg.vn/blogs/${blog.slug}`;

    return `[Chia sẻ kinh nghiệm ${mainGame}] ${blog.title}

Chào anh em, nay mình tổng hợp nhanh một vài kinh nghiệm thực chiến về chủ đề "${blog.title}" để anh em cùng thảo luận và áp dụng khi leo rank nhé:

${plainContent}

Anh em có mẹo nào hay hơn hoặc muốn thảo luận thêm thì comment bên dưới nhé!
---
Tham khảo bản đầy đủ & các bài hướng dẫn ${mainGame} khác tại: ${articleUrl}`;
  };

  const handleCopyTinhteShare = async () => {
    if (!shareBlog) return;
    try {
      await navigator.clipboard.writeText(buildTinhteShareText(shareBlog));
      setCopiedShare(true);
      toast.success('Đã copy bản chia sẻ chuẩn Tinh Tế!');
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      toast.error('Không thể copy tự động, bạn hãy bôi đen và copy thủ công nhé.');
    }
  };

  const fetchBlogs = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<any>('/admin/blogs');
      if (data?.blogs) setBlogs(data.blogs);
    } catch {
      toast.error('Lỗi tải danh sách bài viết');
    } finally {
      setLoading(false);
    }
  };

  const fetchAiConfig = async () => {
    try {
      const data = await apiFetch<any>('/admin/blogs/ai/config');
      if (data?.config) setAiConfig(data.config);
    } catch {
      // Ignore if backend not yet restarted
    }
  };

  useEffect(() => {
    fetchBlogs();
    fetchAiConfig();
  }, []);

  const handleSaveAiConfig = async (nextPartial: Partial<AiBlogAutoConfig>) => {
    setSavingAiConfig(true);
    try {
      const merged = { ...aiConfig, ...nextPartial };
      const data = await apiFetch<any>('/admin/blogs/ai/config', {
        method: 'PUT',
        body: JSON.stringify(merged),
      });
      if (data?.config) {
        setAiConfig(data.config);
        toast.success('Đã cập nhật cấu hình AI tự động đăng bài!');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình AI');
    } finally {
      setSavingAiConfig(false);
    }
  };

  const handleResearchTrending = async (kw?: string) => {
    setResearching(true);
    try {
      const q = (kw ?? researchKeyword).trim();
      const url = q
        ? `/admin/blogs/ai/trending?keyword=${encodeURIComponent(q)}`
        : '/admin/blogs/ai/trending';
      const data = await apiFetch<any>(url);
      setTrendingTopics(data?.topics || []);
      setTrendingKeywords(data?.keywords || []);
      if ((data?.topics || []).length === 0) {
        toast.info('Chưa tìm thấy tin mới từ nguồn RSS với từ khóa này.');
      } else {
        toast.success(`Đã quét được ${data.topics.length} chủ đề tin Game thật đang hot!`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi quét tin Game');
    } finally {
      setResearching(false);
    }
  };

  const handleGenerateFromTopic = async (topic?: TrendingTopic) => {
    const key = topic?.title || '__auto__';
    setGeneratingTopic(key);
    try {
      const data = await apiFetch<any>('/admin/blogs/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          topicTitle: topic?.title,
          sourceUrl: topic?.link,
          sourceName: topic?.source,
          gameTag: topic?.gameTag,
          publishImmediately: aiConfig.autoPublish,
        }),
      });
      if (data?.blog) {
        toast.success(`AI đã biên tập & ${data.blog.isPublished ? 'xuất bản' : 'lưu nháp'}: "${data.blog.title}"`);
        fetchBlogs();
        fetchAiConfig();
      }
    } catch (err: any) {
      toast.error(err?.message || 'AI không thể tạo bài viết lúc này');
    } finally {
      setGeneratingTopic(null);
    }
  };

  const handleReplaceWith10Gaming = async () => {
    setReplacing10(true);
    try {
      const data = await apiFetch<any>('/admin/blogs/ai/replace-10-gaming', {
        method: 'POST',
      });
      toast.success(data?.message || 'Đã cập nhật 10 bài viết chuẩn ngành Game!');
      setReplace10ModalOpen(false);
      fetchBlogs();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi thay thế 10 bài viết');
    } finally {
      setReplacing10(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Vui lòng nhập Tiêu đề bài viết');
      return;
    }
    if (!formData.excerpt.trim()) {
      toast.error('Vui lòng nhập Mô tả ngắn');
      return;
    }
    const strippedContent = formData.content.replace(/<[^>]*>/g, '').trim();
    if (!strippedContent) {
      toast.error('Vui lòng nhập Nội dung bài viết');
      return;
    }

    setSaving(true);
    try {
      const url = editingBlog ? `/admin/blogs/${editingBlog._id}` : '/admin/blogs';
      const method = editingBlog ? 'PUT' : 'POST';

      await apiFetch(url, {
        method,
        body: JSON.stringify({
          title: formData.title.trim(),
          slug: formData.slug.trim() || undefined,
          excerpt: formData.excerpt.trim(),
          content: formData.content,
          thumbnail: formData.thumbnail.trim(),
          isPublished: formData.isPublished,
          tags: formData.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });

      toast.success(editingBlog ? 'Đã cập nhật bài viết thành công' : 'Đã tạo bài viết mới thành công');
      setIsModalOpen(false);
      fetchBlogs();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu bài viết');
    } finally {
      setSaving(false);
    }
  };

  const executeDeleteBlog = async () => {
    if (!deleteBlogId) return;
    setIsDeletingBlog(true);
    try {
      await apiFetch(`/admin/blogs/${deleteBlogId}`, { method: 'DELETE' });
      toast.success('Đã xóa bài viết');
      setDeleteBlogId(null);
      fetchBlogs();
    } catch {
      toast.error('Lỗi xóa bài viết');
    } finally {
      setIsDeletingBlog(false);
    }
  };

  const openModal = (blog?: Blog) => {
    if (blog) {
      setEditingBlog(blog);
      setFormData({
        title: blog.title || '',
        slug: blog.slug || '',
        content: blog.content || '',
        excerpt: blog.excerpt || '',
        thumbnail: blog.thumbnail || '',
        isPublished: Boolean(blog.isPublished),
        tags: (blog.tags || []).join(', '),
      });
    } else {
      setEditingBlog(null);
      setFormData({
        title: '',
        slug: '',
        content: '',
        excerpt: '',
        thumbnail: '/images/games/lol-card.jpg',
        isPublished: true,
        tags: 'Liên Minh Huyền Thoại, Cẩm nang Meta',
      });
    }
    setIsModalOpen(true);
  };

  const appendQuickTag = (tag: string) => {
    const current = formData.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (current.some((t) => t.toLowerCase() === tag.toLowerCase())) return;
    setFormData({ ...formData, tags: [...current, tag].join(', ') });
  };

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blogs.filter((b) => {
      if (statusFilter === 'PUBLISHED' && !b.isPublished) return false;
      if (statusFilter === 'DRAFT' && b.isPublished) return false;
      if (q) {
        const matchTitle = (b.title || '').toLowerCase().includes(q);
        const matchExcerpt = (b.excerpt || '').toLowerCase().includes(q);
        const matchTag = (b.tags || []).some((t) => t.toLowerCase().includes(q));
        if (!matchTitle && !matchExcerpt && !matchTag) return false;
      }
      return true;
    });
  }, [blogs, searchQuery, statusFilter]);

  const publishedCount = blogs.filter((b) => b.isPublished).length;
  const draftCount = blogs.length - publishedCount;
  const totalViews = blogs.reduce((sum, b) => sum + Number(b.views || 0), 0);

  const filteredIds = filteredBlogs.map((b) => b._id);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedBlogIds.includes(id));

  const toggleSelectBlog = (id: string) => {
    setSelectedBlogIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedBlogIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedBlogIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleConfirmBulkAction = async () => {
    if (!bulkAction || selectedBlogIds.length === 0) return;
    setIsProcessingBulk(true);
    try {
      const res = await apiFetch('/api/admin/blogs/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedBlogIds, action: bulkAction }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || 'Đã xử lý hàng loạt thành công');
        setSelectedBlogIds([]);
        setBulkAction(null);
        fetchBlogs();
      } else {
        toast.error(data.message || 'Không thể xử lý hàng loạt');
      }
    } catch {
      toast.error('Lỗi kết nối khi xử lý hàng loạt');
    } finally {
      setIsProcessingBulk(false);
    }
  };

  const handleArchiveOldAi = async () => {
    setIsArchivingOldAi(true);
    try {
      const res = await apiFetch('/api/admin/blogs/archive-old-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: 90, maxViews: 50 }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message);
        if (data.archivedCount > 0) fetchBlogs();
      } else {
        toast.error(data.message || 'Không thể dọn tin AI cũ');
      }
    } catch {
      toast.error('Lỗi kết nối khi dọn tin AI cũ');
    } finally {
      setIsArchivingOldAi(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      {/* Dark Mode Override for Quill Editor */}
      <style jsx global>{`
        .leorank-quill-dark .ql-toolbar.ql-snow {
          background: #18181b;
          border: 1px solid #27272a;
          border-top-left-radius: 0.75rem;
          border-top-right-radius: 0.75rem;
        }
        .leorank-quill-dark .ql-toolbar .ql-stroke {
          stroke: #a1a1aa;
        }
        .leorank-quill-dark .ql-toolbar .ql-fill {
          fill: #a1a1aa;
        }
        .leorank-quill-dark .ql-toolbar .ql-picker {
          color: #d4d4d8;
        }
        .leorank-quill-dark .ql-toolbar button:hover .ql-stroke,
        .leorank-quill-dark .ql-toolbar button.ql-active .ql-stroke {
          stroke: #22d3ee;
        }
        .leorank-quill-dark .ql-container.ql-snow {
          background: #09090b;
          border: 1px solid #27272a;
          border-top: none;
          border-bottom-left-radius: 0.75rem;
          border-bottom-right-radius: 0.75rem;
          color: #f4f4f5;
          font-size: 14px;
          min-height: 260px;
          max-height: 360px;
          overflow-y: auto;
        }
        .leorank-quill-dark .ql-editor {
          min-height: 250px;
        }
        .leorank-quill-dark .ql-editor.ql-blank::before {
          color: #52525b;
          font-style: normal;
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
            <FileText className="text-blue-400 shrink-0" size={24} />
            <span className="truncate">Quản lý Bài viết &amp; Tin tức Game</span>
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
            Trung tâm biên tập nội dung chuẩn SEO và AI tự động nghiên cứu tin tức ngành Game.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setReplace10ModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <Wand2 size={15} />
            <span>Bộ 10 Bài Chuẩn Game</span>
          </button>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap shrink-0 shadow-lg shadow-blue-600/20"
          >
            <Plus size={16} />
            <span>Viết bài mới</span>
          </button>
        </div>
      </div>

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Tổng bài viết</p>
            <p className="text-2xl font-black text-white mt-0.5 tabular-nums">{blogs.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
            <FileText size={18} />
          </div>
        </div>
        <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Đang xuất bản / Nháp</p>
            <p className="text-2xl font-black text-emerald-400 mt-0.5 tabular-nums">
              {publishedCount}{' '}
              <span className="text-sm font-semibold text-zinc-500">/ {draftCount} nháp</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <CheckCircle2 size={18} />
          </div>
        </div>
        <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Tổng lượt đọc</p>
            <p className="text-2xl font-black text-cyan-400 mt-0.5 tabular-nums">
              {totalViews.toLocaleString('vi-VN')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
            <Eye size={18} />
          </div>
        </div>
      </div>

      {/* AI Auto-Research & Auto-Publish Studio */}
      <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/25 via-zinc-900/90 to-zinc-950 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center text-cyan-400 shrink-0 mt-0.5">
              <Bot size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-white">
                  AI Tự Động Nghiên Cứu &amp; Đăng Tin Game
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 whitespace-nowrap">
                  <ShieldCheck size={11} /> Nguồn thật • Chống bịa đặt
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                AI quét tin nóng ngành Game từ nguồn RSS chính thống, biên tập chuẩn SEO (không bịa số liệu/tin giả) và tự động đăng lên mục Tin tức mỗi 09:00 sáng.
              </p>
            </div>
          </div>

          {/* Auto-Publish Clear Switch & Segmented Mode Control */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Toggle Switch: Bật / Tắt tự động hàng ngày */}
            <button
              type="button"
              role="switch"
              aria-checked={aiConfig.enabled}
              disabled={savingAiConfig}
              onClick={() => handleSaveAiConfig({ enabled: !aiConfig.enabled })}
              className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border transition cursor-pointer whitespace-nowrap ${
                aiConfig.enabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'
              }`}
              title="Bật để hệ thống tự quét tin Game & viết 1 bài lúc 09:00 sáng mỗi ngày"
            >
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  aiConfig.enabled ? 'bg-emerald-500' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                    aiConfig.enabled ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </span>
              <span className="text-xs font-bold">
                Tự chạy 09:00 hằng ngày: {aiConfig.enabled ? 'BẬT' : 'TẮT'}
              </span>
            </button>

            {/* Segmented Control: Chọn rõ ràng Đăng công khai hay Lưu nháp */}
            <div className="inline-flex items-center p-1 rounded-xl bg-zinc-950 border border-zinc-800">
              <button
                type="button"
                disabled={savingAiConfig}
                onClick={() => {
                  if (!aiConfig.autoPublish) handleSaveAiConfig({ autoPublish: true });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  aiConfig.autoPublish
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
                }`}
              >
                Đăng công khai
              </button>
              <button
                type="button"
                disabled={savingAiConfig}
                onClick={() => {
                  if (aiConfig.autoPublish) handleSaveAiConfig({ autoPublish: false });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  !aiConfig.autoPublish
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
                }`}
              >
                Lưu bản nháp
              </button>
            </div>
          </div>
        </div>

        {/* Research Toolbar */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={researchKeyword}
              onChange={(e) => setResearchKeyword(e.target.value)}
              placeholder="Nhập từ khóa ngành Game cần nghiên cứu (VD: Valorant, LCK, Liên Quân, ĐTCL)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-950/90 border border-zinc-800 focus:border-cyan-500/50 outline-none text-base sm:text-xs text-white placeholder:text-zinc-500"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleResearchTrending()}
              disabled={researching}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {researching ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
              <span>Quét Tin Hot</span>
            </button>
            <button
              type="button"
              onClick={() => handleGenerateFromTopic()}
              disabled={generatingTopic !== null}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {generatingTopic === '__auto__' ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Sparkles size={14} />
              )}
              <span>AI Tự Đăng 1 Bài Ngay</span>
            </button>
          </div>
        </div>

        {/* Trending Keywords & RSS Results */}
        {trendingKeywords.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-zinc-500 mr-1">Từ khóa hot:</span>
            {trendingKeywords.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => {
                  setResearchKeyword(kw);
                  handleResearchTrending(kw);
                }}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-cyan-500/15 border border-zinc-800 hover:border-cyan-500/40 text-[11px] text-zinc-300 hover:text-cyan-300 transition cursor-pointer whitespace-nowrap"
              >
                #{kw}
              </button>
            ))}
          </div>
        )}

        {trendingTopics.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
            {trendingTopics.slice(0, 6).map((topic, idx) => {
              const isGen = generatingTopic === topic.title;
              return (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 hover:border-cyan-500/35 flex items-start justify-between gap-3 transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[10px] font-bold whitespace-nowrap">
                        {topic.gameTag}
                      </span>
                      <span className="text-[10px] text-zinc-500 truncate">{topic.source}</span>
                    </div>
                    <p className="text-xs font-bold text-zinc-100 line-clamp-2 leading-snug">
                      {topic.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={generatingTopic !== null}
                    onClick={() => handleGenerateFromTopic(topic)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {isGen ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                    <span>Viết bài</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm bài viết theo tiêu đề, mô tả hoặc tag..."
            className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-blue-500/50 outline-none text-base sm:text-xs text-white placeholder:text-zinc-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: `Tất cả (${blogs.length})` },
              { id: 'PUBLISHED', label: `Published (${publishedCount})` },
              { id: 'DRAFT', label: `Draft (${draftCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-blue-600/20 border-blue-500/50 text-blue-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Actions & Auto-Archive Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-zinc-900/60 border border-zinc-800/80 rounded-xl px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSelectAllFiltered}
            disabled={filteredBlogs.length === 0}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer disabled:opacity-40 ${
              allFilteredSelected
                ? 'bg-blue-500/20 border-blue-500/50 text-blue-300'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white'
            }`}
          >
            {allFilteredSelected ? (
              <CheckSquare size={14} className="text-blue-400" />
            ) : (
              <Square size={14} className="text-zinc-500" />
            )}
            <span>
              {allFilteredSelected
                ? 'Bỏ chọn tất cả'
                : `Chọn tất cả (${filteredBlogs.length})`}
            </span>
          </button>

          {selectedBlogIds.length > 0 && (
            <>
              <span className="text-xs font-bold text-blue-300 px-1">
                Đã chọn {selectedBlogIds.length} bài:
              </span>
              <button
                type="button"
                onClick={() => setBulkAction('UNPUBLISH')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 transition cursor-pointer"
              >
                <EyeOff size={13} />
                <span>Ẩn bài (Draft)</span>
              </button>
              <button
                type="button"
                onClick={() => setBulkAction('PUBLISH')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 transition cursor-pointer"
              >
                <CheckCircle2 size={13} />
                <span>Đăng lại</span>
              </button>
              <button
                type="button"
                onClick={() => setBulkAction('DELETE')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 transition cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Xóa ({selectedBlogIds.length})</span>
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleArchiveOldAi}
          disabled={isArchivingOldAi}
          title="Chuyển các bài AI Research đã đăng > 90 ngày và có < 50 lượt đọc sang trạng thái Nháp (không xóa link SEO)"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-zinc-950 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-300 hover:text-white transition cursor-pointer disabled:opacity-50"
        >
          {isArchivingOldAi ? (
            <Loader2 size={13} className="animate-spin text-cyan-400" />
          ) : (
            <Archive size={13} className="text-cyan-400" />
          )}
          <span>Dọn tin AI cũ (&gt;90 ngày)</span>
        </button>
      </div>

      {/* Blog Grid */}
      {loading ? (
        <div className="flex justify-center p-20">
          <Loader2 className="animate-spin text-blue-500 w-7 h-7" />
        </div>
      ) : filteredBlogs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center">
          <p className="text-sm font-bold text-white mb-1">Không tìm thấy bài viết nào</p>
          <p className="text-xs text-zinc-500">
            Thử đổi từ khóa tìm kiếm hoặc bấm &ldquo;Viết bài mới&rdquo; / &ldquo;Bộ 10 Bài Chuẩn Game&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBlogs.map((blog) => {
            const isSelected = selectedBlogIds.includes(blog._id);
            return (
            <div
              key={blog._id}
              className={`bg-zinc-900/90 border rounded-2xl overflow-hidden group transition-all flex flex-col justify-between ${
                isSelected
                  ? 'border-blue-500 ring-1 ring-blue-500/40'
                  : 'border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div>
                <div className="relative h-44 bg-zinc-950 overflow-hidden">
                  {blog.thumbnail ? (
                    <img
                      src={blog.thumbnail}
                      alt={blog.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-zinc-600">
                      <ImageIcon size={32} />
                    </div>
                  )}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleSelectBlog(blog._id)}
                        aria-label={`Chọn bài viết ${blog.title}`}
                        className={`p-1 rounded-md border backdrop-blur-sm transition cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600 border-blue-400 text-white'
                            : 'bg-zinc-950/80 border-zinc-700 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {isSelected ? <CheckSquare size={14} /> : <Square size={14} />}
                      </button>
                      {blog.isAiGenerated && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-cyan-950/90 border border-cyan-500/40 text-cyan-300 backdrop-blur-sm">
                          <Bot size={11} /> AI Research
                        </span>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold shadow-sm whitespace-nowrap ${
                        blog.isPublished
                          ? 'bg-emerald-500/90 text-white'
                          : 'bg-zinc-800/95 text-zinc-300 border border-zinc-700'
                      }`}
                    >
                      {blog.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  {blog.tags && blog.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {blog.tags.slice(0, 3).map((t, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-zinc-800/90 text-zinc-300 text-[10px] font-semibold"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                  <h3 className="font-bold text-white text-base leading-snug line-clamp-2">
                    {blog.title}
                  </h3>
                  <p className="text-zinc-400 text-xs leading-relaxed line-clamp-3">
                    {blog.excerpt}
                  </p>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                  <span className="whitespace-nowrap">
                    {new Date(blog.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Eye size={12} /> {Number(blog.views || 0)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {blog.isPublished && blog.slug && (
                    <a
                      href={`/blogs/${blog.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Xem bài viết công khai"
                      aria-label="Xem bài viết công khai"
                      className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-cyan-300 transition-colors"
                    >
                      <ExternalLink size={15} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShareBlog(blog);
                      setCopiedShare(false);
                    }}
                    title="Tạo bản chia sẻ Tinh Tế / Cộng đồng"
                    aria-label="Tạo bản chia sẻ Tinh Tế"
                    className="p-2 hover:bg-zinc-800 rounded-lg text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    <Share2 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openModal(blog)}
                    title="Chỉnh sửa bài viết"
                    aria-label="Chỉnh sửa bài viết"
                    className="p-2 hover:bg-zinc-800 rounded-lg text-blue-400 transition-colors cursor-pointer"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteBlogId(blog._id)}
                    title="Xóa bài viết"
                    aria-label="Xóa bài viết"
                    className="p-2 hover:bg-zinc-800 rounded-lg text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal (Viewport-Clamped with Sticky Header & Footer) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-5xl max-h-[calc(100dvh-2rem)] flex flex-col shadow-2xl overflow-hidden">
            {/* Sticky Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900 shrink-0">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-white">
                  {editingBlog ? 'Chỉnh sửa bài viết' : 'Viết bài mới'}
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Các trường có dấu <span className="text-rose-500 font-bold">*</span> là bắt buộc.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Đóng hộp thoại"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Body */}
            <form
              id="admin-blog-form"
              onSubmit={handleSubmit}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left Column: Metadata */}
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                      Tiêu đề bài viết <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Nhập tiêu đề hấp dẫn, chuẩn SEO..."
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                      Mô tả ngắn (Excerpt) <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={formData.excerpt}
                      onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                      placeholder="Tóm tắt nội dung bài viết (120–160 ký tự)..."
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                      Ảnh Thumbnail (URL)
                    </label>
                    <input
                      type="text"
                      value={formData.thumbnail}
                      onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                      placeholder="/images/games/lol-card.jpg hoặc https://..."
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-base sm:text-xs text-white focus:border-blue-500 outline-none"
                    />
                    {/* Quick Game Banner Presets + Auto Dynamic Branded Cover */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          const firstTag = formData.tags.split(',')[0]?.trim() || 'Liên Minh Huyền Thoại';
                          const titleText = formData.title.trim() || 'Tin Tức & Cẩm Nang Leo Rank Esports';
                          setFormData({
                            ...formData,
                            thumbnail: `/api/og/blog?title=${encodeURIComponent(titleText)}&game=${encodeURIComponent(firstTag)}`,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold border bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 transition cursor-pointer"
                      >
                        <Sparkles size={11} /> Tự tạo ảnh bìa LEORANK
                      </button>
                      {PRESET_THUMBNAILS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setFormData({ ...formData, thumbnail: preset.url })}
                          className={`px-2 py-1 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                            formData.thumbnail === preset.url
                              ? 'bg-blue-600/25 border-blue-500 text-blue-300'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    {formData.thumbnail && (
                      <div className="mt-2.5 rounded-xl overflow-hidden border border-zinc-800 h-28 bg-zinc-950">
                        <img
                          src={formData.thumbnail}
                          alt="Thumbnail preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                      Tags &amp; Danh mục (phân cách bằng dấu phẩy)
                    </label>
                    <div className="relative">
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
                      <input
                        type="text"
                        value={formData.tags}
                        onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                        placeholder="Liên Minh Huyền Thoại, Cẩm nang Meta..."
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3.5 py-2 text-base sm:text-xs text-white focus:border-blue-500 outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {QUICK_TAGS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => appendQuickTag(t)}
                          className="px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[10px] text-zinc-400 hover:text-cyan-300 cursor-pointer"
                        >
                          + {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isPublished}
                      onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
                      className="w-4 h-4 rounded bg-zinc-800 border-zinc-700 text-blue-600 focus:ring-0"
                    />
                    <span className="text-xs font-bold text-white">
                      Xuất bản công khai ngay trên trang Tin tức
                    </span>
                  </label>
                </div>

                {/* Right Column: Rich Text Content */}
                <div className="lg:col-span-7 flex flex-col">
                  <label className="block text-xs font-bold text-zinc-300 mb-1.5">
                    Nội dung bài viết <span className="text-rose-500">*</span>
                  </label>
                  <div className="leorank-quill-dark flex-1">
                    <QuillEditor
                      value={formData.content}
                      onChange={(value) => setFormData({ ...formData, content: value })}
                    />
                  </div>
                </div>
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-4 sm:px-6 py-3.5 border-t border-zinc-800 bg-zinc-900 flex justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                form="admin-blog-form"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                <span>{editingBlog ? 'Lưu thay đổi' : 'Đăng bài viết'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Bulk Action Modal */}
      <ConfirmModal
        isOpen={Boolean(bulkAction)}
        onClose={() => !isProcessingBulk && setBulkAction(null)}
        onConfirm={handleConfirmBulkAction}
        isLoading={isProcessingBulk}
        title={
          bulkAction === 'DELETE'
            ? `Xóa vĩnh viễn ${selectedBlogIds.length} bài viết đã chọn?`
            : bulkAction === 'UNPUBLISH'
              ? `Ẩn ${selectedBlogIds.length} bài viết đã chọn (chuyển sang Nháp)?`
              : `Xuất bản lại ${selectedBlogIds.length} bài viết đã chọn?`
        }
        variant={bulkAction === 'DELETE' ? 'danger' : bulkAction === 'UNPUBLISH' ? 'warning' : 'success'}
        confirmText={
          bulkAction === 'DELETE'
            ? `Xác nhận Xóa (${selectedBlogIds.length})`
            : bulkAction === 'UNPUBLISH'
              ? 'Xác nhận Ẩn bài'
              : 'Xác nhận Đăng lại'
        }
        cancelText="Hủy"
        description={
          bulkAction === 'DELETE'
            ? 'Thao tác này sẽ xóa vĩnh viễn các bài viết đã chọn khỏi hệ thống. Nếu muốn giữ URL SEO, bạn nên chọn "Ẩn bài (Draft)".'
            : bulkAction === 'UNPUBLISH'
              ? 'Các bài viết này sẽ được ẩn khỏi trang công khai /blogs nhưng vẫn giữ nguyên dữ liệu trong Admin CMS.'
              : 'Các bài viết đã chọn sẽ được hiển thị công khai trở lại trên trang /blogs.'
        }
      />

      {/* Confirm Delete Blog Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteBlogId)}
        onClose={() => setDeleteBlogId(null)}
        onConfirm={executeDeleteBlog}
        isLoading={isDeletingBlog}
        title="Xóa Bài Viết?"
        variant="danger"
        confirmText="Xác nhận Xóa"
        cancelText="Đóng"
        description="Bạn có chắc chắn muốn xóa bài viết này không? Bài viết sẽ bị gỡ bỏ hoàn toàn khỏi hệ thống tin tức."
      />

      {/* Confirm Replace With 10 Gaming Articles Modal */}
      <ConfirmModal
        isOpen={replace10ModalOpen}
        onClose={() => setReplace10ModalOpen(false)}
        onConfirm={handleReplaceWith10Gaming}
        isLoading={replacing10}
        title="Thay thế toàn bộ bằng 10 bài viết chuẩn ngành Game?"
        variant="warning"
        confirmText="Xác nhận thay thế (10 bài)"
        cancelText="Hủy"
        description="Thao tác này sẽ thay thế toàn bộ các bài viết hiện có bằng 10 bài viết chuyên sâu, xác thực về ngành Game (LMHT, Valorant, Liên Quân, ĐTCL, Tốc Chiến, CS2, Esports & Bảo mật tài khoản)."
      />

      {/* Tinh Tế / Community Share Modal */}
      {shareBlog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[calc(100dvh-2rem)] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <Share2 size={18} className="text-amber-400 shrink-0" />
                  <span className="truncate">Bản Chia Sẻ Chuẩn Tinh Tế / Cộng Đồng</span>
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Giọng văn chia sẻ tự nhiên, chỉ chèn 1 link nguồn ở cuối bài để tránh bị Mod xóa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareBlog(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5">
              <textarea
                readOnly
                rows={14}
                value={buildTinhteShareText(shareBlog)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-xs sm:text-sm text-zinc-200 leading-relaxed outline-none font-sans"
              />
            </div>

            <div className="px-5 py-3.5 border-t border-zinc-800 bg-zinc-900 flex items-center justify-between gap-3 shrink-0">
              <a
                href="https://tinhte.vn/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 hover:text-cyan-300"
              >
                <ExternalLink size={14} /> Mở tinhte.vn
              </a>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShareBlog(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleCopyTinhteShare}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black transition cursor-pointer"
                >
                  {copiedShare ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedShare ? 'Đã Copy!' : 'Copy Toàn Bộ'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
