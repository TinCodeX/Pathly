import Link from 'next/link';
import { EmptyState } from '@/components/ui';

export default function NotFound() {
  return (
    <EmptyState
      title="Page not found"
      description="The page you requested does not exist or may have moved."
      action={
        <Link href="/" className="btn btn--primary btn--sm">
          Back to home
        </Link>
      }
    />
  );
}
