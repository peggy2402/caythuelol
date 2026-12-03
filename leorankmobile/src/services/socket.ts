import { io, type Socket } from 'socket.io-client';

import { getSiteBaseUrl } from '@/services/api';
import { secureStorage } from '@/services/storage';

let socketInstance: Socket | null = null;

function getSocketEndpoint(): string {
  return (process.env.EXPO_PUBLIC_SOCKET_URL || getSiteBaseUrl()).replace(/\/+$/, '');
}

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

  socketInstance = io(getSocketEndpoint(), {
    transports: ['websocket', 'polling'],
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 2000,
  });

  socketInstance.on('connect', () => {
    if (userId) {
      socketInstance?.emit('join_user', userId);
    }
  });

  return socketInstance;
}

export function getSocket(): Socket | null {
  return socketInstance;
}

export function disconnectLeoRankSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
