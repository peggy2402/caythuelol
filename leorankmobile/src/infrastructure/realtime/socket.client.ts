import { io, type Socket } from 'socket.io-client';

import { env } from '@/core/config/env';
import { logger } from '@/core/logger/logger';
import { secureStorage } from '@/core/storage/secure-storage';

type SocketEventListener = (payload: unknown) => void;
type SocketConnectListener = () => void;

let socketInstance: Socket | null = null;
let activeSocketToken: string | null = null;
const eventRegistry = new Map<string, Set<SocketEventListener>>();
const connectRegistry = new Set<SocketConnectListener>();

function bindRegisteredListeners(sock: Socket): void {
  for (const [event, listeners] of eventRegistry.entries()) {
    for (const listener of listeners) {
      sock.off(event, listener);
      sock.on(event, listener);
    }
  }
}

export function onLeoRankSocketEvent<T = unknown>(
  event: string,
  listener: (payload: T) => void
): () => void {
  const wrapped = listener as SocketEventListener;
  let set = eventRegistry.get(event);
  if (!set) {
    set = new Set();
    eventRegistry.set(event, set);
  }
  set.add(wrapped);

  if (socketInstance) {
    socketInstance.off(event, wrapped);
    socketInstance.on(event, wrapped);
  }

  return () => {
    eventRegistry.get(event)?.delete(wrapped);
    socketInstance?.off(event, wrapped);
  };
}

export function onLeoRankSocketConnect(listener: SocketConnectListener): () => void {
  connectRegistry.add(listener);
  if (socketInstance?.connected) {
    listener();
  }
  return () => {
    connectRegistry.delete(listener);
  };
}

export async function connectLeoRankSocket(userId?: string): Promise<Socket | null> {
  const token = await secureStorage.getToken();
  if (!token) return null;

  // Nếu đang kết nối với ĐÚNG JWT hiện tại thì chỉ cần join lại room
  if (socketInstance?.connected && activeSocketToken === token) {
    if (userId) {
      socketInstance.emit('join_user', userId);
    }
    bindRegisteredListeners(socketInstance);
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  activeSocketToken = token;
  socketInstance = io(env.socketUrl, {
    transports: ['websocket', 'polling'],
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 2000,
    reconnectionDelayMax: 10000,
  });

  bindRegisteredListeners(socketInstance);

  socketInstance.on('connect', () => {
    logger.debug('Socket', 'Connected to LeoRank realtime server');
    if (userId) {
      socketInstance?.emit('join_user', userId);
    }
    for (const listener of connectRegistry) {
      try {
        listener();
      } catch {
        // Ignore individual listener errors
      }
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
  activeSocketToken = null;
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
