import type { ReactNode } from 'react'

type LoadingStateProps = { label?: string; compact?: boolean }

export function LoadingState({ label = 'Loading…', compact = false }: LoadingStateProps) {
  return (
    <div className={`status-panel status-panel--loading${compact ? ' status-panel--compact' : ''}`} role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

type ErrorStateProps = { title?: string; message: string; onRetry?: () => void }

export function ErrorState({ title = 'Something went wrong', message, onRetry }: ErrorStateProps) {
  return (
    <section className="status-panel status-panel--error" role="alert">
      <span className="state-icon" aria-hidden="true">!</span>
      <div className="status-copy">
        <h2>{title}</h2>
        <p>{message}</p>
      </div>
      {onRetry ? <button className="button button--quiet" onClick={onRetry}>Try again</button> : null}
    </section>
  )
}

type EmptyStateProps = { title: string; description: string; action?: ReactNode; icon?: string }

export function EmptyState({ title, description, action, icon = '✳' }: EmptyStateProps) {
  return (
    <section className="empty-state">
      <span className="empty-state__icon" aria-hidden="true">{icon}</span>
      <h2>{title}</h2>
      <p>{description}</p>
      {action ? <div className="empty-state__action">{action}</div> : null}
    </section>
  )
}
