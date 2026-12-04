type ResetListener = () => void;

const listeners = new Set<ResetListener>();

/**
 * Allows feature stores to register a cleanup callback executed on logout or 401
 * without introducing circular dependencies between authentication and business features.
 */
export function registerSessionResetListener(listener: ResetListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifySessionReset(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // Never block logout on a store cleanup error
    }
  }
}
