import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="state-panel" role="region" aria-label={title}>
      <h2 className="state-panel__title">{title}</h2>
      <p className="state-panel__message">{description}</p>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
