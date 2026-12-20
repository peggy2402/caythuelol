import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import BlogDetailClient from '@/components/BlogDetailClient';

// Hàm tạo metadata động cho SEO
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  try {
    const { slug } = await params;
    // Cần thay thế bằng URL production của bạn
    const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/blogs/${slug}`);
    if (!res.ok) return { title: 'Bài viết không tồn tại' };

    const { blog } = await res.json();
    const coverUrl =
      blog.coverImage ||
      `/api/og/blog?title=${encodeURIComponent(blog.title || '')}&game=${encodeURIComponent(blog.game || 'Esports')}`;

    const rawTitle = String(blog.title || '').trim();
    const seoTitle =
      rawTitle.length > 47
        ? `${rawTitle.slice(0, 44).replace(/\s+\S*$/, '')}...`
        : rawTitle;
    const rawDesc = String(blog.excerpt || '').trim();
    const seoDesc =
      rawDesc.length > 155
        ? `${rawDesc.slice(0, 152).replace(/\s+\S*$/, '')}...`
        : rawDesc;

    return {
      title: seoTitle,
      description: seoDesc,
      alternates: {
        canonical: `/blogs/${slug}`,
      },
      robots: {
        index: true,
        follow: true,
      },
      openGraph: {
        title: rawTitle,
        description: seoDesc,
        url: `/blogs/${slug}`,
        type: 'article',
        images: [{ url: coverUrl, width: 1200, height: 630, alt: rawTitle }],
      },
    };
  } catch (error) {
    return { title: 'Lỗi', description: 'Không thể tải nội dung bài viết.' };
  }
}

async function getPageData(slug: string) {
  try {
    const [postRes, commentsRes, popularRes] = await Promise.all([
      fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/blogs/${slug}`, { cache: 'no-store' }),
      fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/blogs/${slug}/comments`, { cache: 'no-store' }),
      fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/blogs/popular`, { cache: 'no-store' })
    ]);

    if (!postRes.ok) return null;

    const postData = await postRes.json();
    const commentsData = await commentsRes.json();
    const popularData = await popularRes.json();

    return {
      initialPost: postData.blog,
      initialRelatedPosts: postData.relatedPosts || [],
      initialComments: commentsData.comments || [],
      initialPopularPosts: popularData.blogs || [],
    };
  } catch (error) {
    console.error("Failed to fetch page data:", error);
    return null;
  }
}

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPageData(slug);

  if (!data) {
    notFound();
  }

  return (
    <BlogDetailClient {...data} slug={slug} />
  );
}
