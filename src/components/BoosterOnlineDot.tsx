'use client';

import { useEffect, useState } from 'react';
import { socket } from '@/lib/socket';

interface BoosterOnlineDotProps {
  userId?: string;
}

export default function BoosterOnlineDot({ userId }: BoosterOnlineDotProps) {
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    const targetId = String(userId || '').trim();
    if (!targetId) return;

    if (!socket.connected) {
      socket.connect();
    }

    const handleUserStatus = (payload: { userId?: string; status?: string }) => {
      if (!payload?.userId || String(payload.userId) !== targetId) return;
      setIsOnline(payload.status === 'online');
    };

    const queryStatus = () => {
      socket.emit('check_online', targetId);
    };

    socket.on('user_status', handleUserStatus);
    socket.on('connect', queryStatus);
    queryStatus();

    return () => {
      socket.off('user_status', handleUserStatus);
      socket.off('connect', queryStatus);
    };
  }, [userId]);

  return (
    <span
      className={`absolute -bottom-0.5 -right-0.5 z-20 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#11131A] transition-colors ${
        isOnline
          ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]'
          : 'bg-zinc-600'
      }`}
      title={isOnline ? 'Đang trực tuyến (Realtime)' : 'Đang ngoại tuyến'}
      aria-label={isOnline ? 'Đang trực tuyến' : 'Đang ngoại tuyến'}
    >
      {isOnline && (
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
      )}
    </span>
  );
}
