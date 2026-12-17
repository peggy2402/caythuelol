'use client';

import ClientErrorRecovery from '@/components/ClientErrorRecovery';

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ClientErrorRecovery error={error} reset={reset} />;
}
