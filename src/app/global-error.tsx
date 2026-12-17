'use client';

import ClientErrorRecovery from '@/components/ClientErrorRecovery';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="vi">
      <body className="bg-zinc-950 text-zinc-100 antialiased">
        <ClientErrorRecovery error={error} reset={reset} />
      </body>
    </html>
  );
}
