'use client';

import React from 'react';
import { motion } from 'framer-motion';

const SILKY_EASE = [0.16, 1, 0.3, 1] as const;

export interface DashboardFadeSlideInProps {
  delay?: number;
  offsetY?: number;
  scaleFrom?: number;
  duration?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Hiệu ứng xuất hiện mượt 60–120fps đồng bộ 1:1 với `FadeSlideIn` trên LeoRank Mobile
 * (`Easing.bezier(0.16, 1, 0.3, 1)` + translateY + subtle scale).
 */
export function DashboardFadeSlideIn({
  delay = 0,
  offsetY = 16,
  scaleFrom = 0.985,
  duration = 0.42,
  className,
  children,
}: DashboardFadeSlideInProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: offsetY, scale: scaleFrom }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration, delay, ease: SILKY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

type PulseColor = 'cyan' | 'emerald' | 'blue' | 'amber' | 'rose';

const PULSE_COLOR_MAP: Record<PulseColor, { ring: string; dot: string }> = {
  cyan: { ring: 'bg-cyan-400', dot: 'bg-cyan-400' },
  emerald: { ring: 'bg-emerald-400', dot: 'bg-emerald-400' },
  blue: { ring: 'bg-blue-400', dot: 'bg-blue-500' },
  amber: { ring: 'bg-amber-400', dot: 'bg-amber-400' },
  rose: { ring: 'bg-rose-400', dot: 'bg-rose-500' },
};

/**
 * Chấm trạng thái tỏa sóng radar liên tục đồng bộ 1:1 với `PulseDot` trên LeoRank Mobile.
 */
export function DashboardPulseDot({
  color = 'cyan',
  size = 'sm',
}: {
  color?: PulseColor;
  size?: 'xs' | 'sm';
}) {
  const palette = PULSE_COLOR_MAP[color];
  const dim = size === 'xs' ? 'h-1.5 w-1.5' : 'h-2 w-2';
  return (
    <span className={`relative inline-flex shrink-0 ${dim}`}>
      <span
        className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${palette.ring}`}
      />
      <span className={`relative inline-flex rounded-full ${dim} ${palette.dot}`} />
    </span>
  );
}
