import type { ReactNode } from 'react';
import { useId } from 'react';

export function Brand() {
  return (
    <span className="brand">
      <svg width="33" height="38" viewBox="0 0 32 38" fill="none" aria-hidden="true">
        <path
          d="M16 2 29 7v12c0 8-7 14-13 17C10 33 3 27 3 19V7L16 2Z"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          d="M10 14v12m6-15v20m6-17v12M5 13l11-4 11 4"
          stroke="currentColor"
          strokeWidth="2.5"
        />
      </svg>
      <span>DwaarPal</span>
    </span>
  );
}

export function Badge({ value }: { value: string }) {
  return <span className={`badge badge-${value.toLowerCase()}`}>{value.replaceAll('_', ' ')}</span>;
}

export function PageHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>
      {children}
    </header>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return <div className="notice">{children}</div>;
}

export function ErrorMessage({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p className="message error" role="alert">
      {error instanceof Error ? error.message : 'Something went wrong. Please try again.'}
    </p>
  );
}

export function QueryState({
  pending,
  error,
  retry,
}: {
  pending: boolean;
  error: unknown;
  retry: () => unknown;
}) {
  if (pending)
    return (
      <p className="loading" role="status">
        Loading…
      </p>
    );
  if (error)
    return (
      <div>
        <ErrorMessage error={error} />
        <button className="button secondary" onClick={() => void retry()}>
          Try again
        </button>
      </div>
    );
  return null;
}

export function EmptyState({ title, children, icon }: { title: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="empty-state">
      <span className="empty-mark" aria-hidden="true">
        {icon ?? '◇'}
      </span>
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}

export function ConfirmAction({
  title,
  description,
  pending,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  // Inline confirmation keeps keyboard focus in the normal page flow.
  return (
    <section className="confirmation" aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      <p>{description}</p>
      <div className="actions">
        <button className="button danger" disabled={pending} onClick={onConfirm}>
          {pending ? 'Saving…' : 'Confirm'}
        </button>
        <button className="button secondary" disabled={pending} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}
