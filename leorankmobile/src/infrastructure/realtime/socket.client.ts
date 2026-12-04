import { io, type Socket } from 'socket.io-client';

import { env } from '@/core/config/env';
import { logger } from '@/core/logger/logger';
import { secureStorage } from '@/core/storage/secure-storage';

let socketInstance: Socket | null = null;

export async function connectLeoRankSocket(userId?: string): Promise<Socket | null> {
  const token = await secureStorage.getToken();
  if (!token) return null;

  if (socketInstance?.connected) {
    if (userId) {
      socketInstance.emit('join_user', userId);
    }
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  socketInstance = io(env.socketUrl, {
    transports: ['websocket', 'polling'],
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 2000,
  });

  socketInstance.on('connect', () => {
    logger.debug('Socket', 'Connected to LeoRank realtime server');
    if (userId) {
      socketInstance?.emit('join_user', userId);
    }
  });

  socketInstance.on('connect_error', (err) => {
    logger.warn('Socket', 'Realtime connection error', { message: err.message });
  });

  return socketInstance;
}

export function getLeoRankSocket(): Socket | null {
  return socketInstance;
}

export function disconnectLeoRankSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
