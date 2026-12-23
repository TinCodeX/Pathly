'use client';

import { ErrorState } from '@/components/ui';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Unable to display this page"
      message="An unexpected error occurred while rendering Pathly. Please try again."
      onRetry={reset}
    />
  );
}
