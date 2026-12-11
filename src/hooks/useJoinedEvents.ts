'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { PromoEvent } from '@/lib/events';

const EVENTS_JOINED_UPDATED_EVENT = 'events-joined-updated';

function readLocalJoinedEvents(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const rawUser = localStorage.getItem('user');
    if (!rawUser) return [];
    const parsed = JSON.parse(rawUser);
    if (Array.isArray(parsed?.listEventJoined)) {
      return parsed.listEventJoined.filter((id: unknown) => typeof id === 'string');
    }
  } catch {
    // Ignore malformed localStorage
  }
  return [];
}

function writeLocalJoinedEvents(listEventJoined: string[]) {
  if (typeof window === 'undefined') return;
  try {
    const rawUser = localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      parsed.listEventJoined = listEventJoined;
      localStorage.setItem('user', JSON.stringify(parsed));
    }
  } catch {
    // Ignore storage errors
  }
}

export function useJoinedEvents() {
  const [listEventJoined, setListEventJoined] = useState<string[]>([]);
  const [joiningEventId, setJoiningEventId] = useState<string | null>(null);

  const fetchJoinedEvents = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('token');
    if (!token) {
      setListEventJoined([]);
      return;
    }

    try {
      const res = await fetch('/api/user/events/joined', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.listEventJoined)) {
          setListEventJoined(data.listEventJoined);
          writeLocalJoinedEvents(data.listEventJoined);
        }
      }
    } catch {
      // Non-blocking fallback to cached local list
    }
  }, []);

  useEffect(() => {
    setListEventJoined(readLocalJoinedEvents());
    fetchJoinedEvents();

    const handleSynced = (e: Event) => {
      const custom = e as CustomEvent<string[]>;
      if (Array.isArray(custom.detail)) {
        setListEventJoined(custom.detail);
      } else {
        setListEventJoined(readLocalJoinedEvents());
      }
    };

    const handleUserUpdated = () => {
      setListEventJoined(readLocalJoinedEvents());
      fetchJoinedEvents();
    };

    window.addEventListener(EVENTS_JOINED_UPDATED_EVENT, handleSynced);
    window.addEventListener('user-updated', handleUserUpdated);

    return () => {
      window.removeEventListener(EVENTS_JOINED_UPDATED_EVENT, handleSynced);
      window.removeEventListener('user-updated', handleUserUpdated);
    };
  }, [fetchJoinedEvents]);

  const isEventJoined = useCallback(
    (eventId?: string) => {
      if (!eventId) return false;
      return listEventJoined.includes(eventId);
    },
    [listEventJoined]
  );

  const joinEvent = useCallback(
    async (evt: Pick<PromoEvent, 'id' | 'title'>): Promise<boolean> => {
      if (!evt?.id) return false;

      if (listEventJoined.includes(evt.id)) {
        toast.info('Bạn đã tham gia sự kiện này rồi!');
        return true;
      }

      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (!token) {
        toast.warning('Vui lòng đăng nhập tài khoản để tham gia sự kiện!');
        return false;
      }

      setJoiningEventId(evt.id);
      try {
        const res = await fetch('/api/user/events/join', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          credentials: 'include',
          body: JSON.stringify({ eventId: evt.id }),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          if (res.status === 401) {
            toast.warning('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tham gia sự kiện!');
          } else {
            toast.error(data?.message || 'Không thể tham gia sự kiện lúc này. Vui lòng thử lại!');
          }
          return false;
        }

        const updatedList: string[] = Array.isArray(data?.listEventJoined)
          ? data.listEventJoined
          : Array.from(new Set([...listEventJoined, evt.id]));

        setListEventJoined(updatedList);
        writeLocalJoinedEvents(updatedList);
        window.dispatchEvent(
          new CustomEvent<string[]>(EVENTS_JOINED_UPDATED_EVENT, {
            detail: updatedList,
          })
        );
        window.dispatchEvent(new Event('events-catalog-updated'));

        toast.success(
          data?.message || `Đã tham gia sự kiện "${evt.title}" thành công!`
        );
        return true;
      } catch {
        toast.error('Lỗi kết nối khi tham gia sự kiện. Vui lòng thử lại!');
        return false;
      } finally {
        setJoiningEventId(null);
      }
    },
    [listEventJoined]
  );

  return {
    listEventJoined,
    isEventJoined,
    joiningEventId,
    joinEvent,
  };
}
