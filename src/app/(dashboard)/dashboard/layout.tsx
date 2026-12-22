import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardHomeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
