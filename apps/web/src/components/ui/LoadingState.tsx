export interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = 'Loading…' }: LoadingStateProps) {
  return (
    <div className="state-panel" role="status" aria-live="polite" aria-busy="true">
      <span className="spinner" aria-hidden="true" />
      <p className="state-panel__message">{label}</p>
    </div>
  );
}
