import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["mongoose", "ws"],
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "recharts",
      "framer-motion",
      "date-fns",
      "react-icons",
    ],
  },

  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // Cho phép mọi URL avatar từ bất kỳ domain nào
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
      // Google avatar
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },

      // UI avatar generator
      {
        protocol: "https",
        hostname: "ui-avatars.com",
        pathname: "/**",
      },

      // MetaSRC (rank icons)
      {
        protocol: "https",
        hostname: "metasrc.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "img.metasrc.com",
        pathname: "/**",
      },

      // Riot Data Dragon (champion / rank icons)
      {
        protocol: "https",
        hostname: "ddragon.leagueoflegends.com",
        pathname: "/**",
      },

      // Deeplol CDN
      {
        protocol: "https",
        hostname: "b2c-api-cdn.deeplol.gg",
        pathname: "/**",
      },

      // SEPAY QR
      {
        protocol: "https",
        hostname: "qr.sepay.vn",
        pathname: "/**",
      },

      // Bing
      {
        protocol: "https",
        hostname: "th.bing.com",
        pathname: "/**",
      },

      // Imgur
      {
        protocol: "https",
        hostname: "i.imgur.com",
        pathname: "/**",
      },

      // Discord CDN
      {
        protocol: "https",
        hostname: "cdn.discordapp.com",
        pathname: "/**",
      },

      // GitHub avatars
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
        pathname: "/**",
      },

      // Twitter / X images
      {
        protocol: "https",
        hostname: "pbs.twimg.com",
        pathname: "/**",
      },
      // Bing 
      {
        protocol: "https",
        hostname: "www.bing.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**"
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**"
      }
    ],
  },

  eslint: {
    ignoreDuringBuilds: true,
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },

  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://api.leorankgg.vn';
    return {
      beforeFiles: [
        {
          // Giữ lại /api/og/* và /api/tft/* (Next.js routes) không bị proxy sang Backend Render
          source: '/api/:path((?!og/|tft/).*)',
          destination: `${apiUrl}/api/:path`,
        },
        {
          source: '/media/:path*',
          destination: 'https://res.cloudinary.com/dgepbbgpb/:path*',
        },
      ],
    };
  },
};

export default nextConfig;