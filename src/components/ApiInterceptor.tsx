'use client';

import { useEffect } from 'react';
import { decodeDynamicEnvelope, isDynamicEnvelope } from '@/lib/dynamic-envelope';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.leorankgg.vn';

export default function ApiInterceptor() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Ghi đè window.fetch để mọi request /api/... từ trình duyệt gọi trực tiếp tới Backend NestJS
    const originalFetch = window.fetch;
    window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
      let targetUrl = input;
      let isOurApi = false;

      if (typeof input === 'string') {
        const isNextTftLocalRoute =
          /^\/api\/tft\/comps\/[^/]+\/detail(\?|$)/.test(input) ||
          /^\/api\/tft\/academy(\?|$)/.test(input);
        if (isNextTftLocalRoute) {
          targetUrl = input;
          isOurApi = false;
        } else if (input.startsWith('/api/')) {
          targetUrl = `${API_BASE_URL}${input}`;
          isOurApi = true;
        } else if (input.startsWith('http://localhost:3000/api/')) {
          targetUrl = input.replace('http://localhost:3000/api/', `${API_BASE_URL}/api/`);
          isOurApi = true;
        } else if (input.startsWith('https://leorankgg.vn/api/')) {
          targetUrl = input.replace('https://leorankgg.vn/api/', `${API_BASE_URL}/api/`);
          isOurApi = true;
        } else if (input.startsWith('https://www.leorankgg.vn/api/')) {
          targetUrl = input.replace('https://www.leorankgg.vn/api/', `${API_BASE_URL}/api/`);
          isOurApi = true;
        } else if (input.startsWith('https://leorank.site/api/')) {
          targetUrl = input.replace('https://leorank.site/api/', `${API_BASE_URL}/api/`);
          isOurApi = true;
        } else if (input.startsWith('https://www.leorank.site/api/')) {
          targetUrl = input.replace('https://www.leorank.site/api/', `${API_BASE_URL}/api/`);
          isOurApi = true;
        } else if (input.startsWith(API_BASE_URL)) {
          isOurApi = true;
        }
      }

      // Chỉ gắn token và credentials: 'include' cho API nội bộ của chúng ta
      // Tránh gây lỗi CORS cho các API bên thứ 3 (như ipapi.is, cdn...)
      if (isOurApi) {
        const headers = new Headers(init?.headers || {});
        try {
          const token = localStorage.getItem('token');
          if (token && !headers.has('Authorization')) {
            headers.set('Authorization', `Bearer ${token}`);
          }
        } catch (e) {
          // Safe check
        }

        const res = await originalFetch(targetUrl, {
          ...init,
          headers,
          credentials: init?.credentials || 'include',
        });

        // Phát hiện phiên đăng nhập bị thu hồi do đăng nhập trên thiết bị khác (HTTP fallback cho Socket.IO)
        if (res.status === 401) {
          try {
            const cloned = res.clone();
            const body = await cloned.json().catch(() => null);
            if (body && body.code === 'SESSION_REVOKED') {
              window.dispatchEvent(new CustomEvent('session-revoked', { detail: body }));
            }
          } catch {}
        }

        // Tự động giải mã payload nếu Backend trả về Dynamic Key Envelope
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          try {
            const cloned = res.clone();
            const rawJson = await cloned.json().catch(() => null);
            if (isDynamicEnvelope(rawJson)) {
              const decoded = decodeDynamicEnvelope(rawJson);
              const nextHeaders = new Headers(res.headers);
              nextHeaders.delete('content-length');
              return new Response(JSON.stringify(decoded), {
                status: res.status,
                statusText: res.statusText,
                headers: nextHeaders,
              });
            }
          } catch {}
        }

        return res;
      }

      // Đối với các request bên ngoài (như ipapi, google font, cdn...), giữ nguyên cấu hình gốc
      return originalFetch(targetUrl, init);
    };
  }, []);

  return null;
}

