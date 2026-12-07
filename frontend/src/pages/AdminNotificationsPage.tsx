import { useState } from 'react'
import { PageHeading } from '../components/ui/PageHeading'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useAdminNotifications } from '../hooks/useAdmin'
import { retryAdminNotification } from '../lib/adminApi'
import { errorMessage } from '../lib/catalogApi'
import { formatAppointmentDate, formatTime } from '../lib/formatters'

const FILTERS = ['All', 'Failed', 'Pending', 'Sent'] as const
type Filter = (typeof FILTERS)[number]

function typeLabel(type: string) {
  return type.replaceAll('_', ' ')
}

export function AdminNotificationsPage() {
  const { state, notifications, error, reload, setNotifications } = useAdminNotifications()
  const [filter, setFilter] = useState<Filter>('All')
  const [busyId, setBusyId] = useState('')
  const [actionError, setActionError] = useState('')

  async function retry(jobId: string) {
    setBusyId(jobId)
    setActionError('')
    try {
      const result = await retryAdminNotification(jobId)
      setNotifications((current) =>
        current.map((entry) =>
          entry.id === result.notification.id ? result.notification : entry,
        ),
      )
    } catch (cause) {
      setActionError(errorMessage(cause, 'That notification could not be retried.'))
    } finally {
      setBusyId('')
    }
  }

  const visible =
    filter === 'All'
      ? notifications
      : notifications.filter(
          (entry) => entry.status === filter.toLowerCase(),
        )

  const failedCount = notifications.filter((entry) => entry.status === 'failed').length

  return (
    <div className="admin-notifications-page">
      <PageHeading
        eyebrow="BOOKING OPERATIONS"
        title="Notifications"
        description="Every booking, cancellation and reassignment queues a notification. The provider is log-only, so delivery writes a log entry instead of an email."
      />

      {actionError ? (
        <p className="auth-message auth-message--error" role="alert">{actionError}</p>
      ) : null}

      {failedCount > 0 ? (
        <p className="admin-notice" role="status">
          {failedCount} notification{failedCount === 1 ? '' : 's'} failed delivery and can be retried.
        </p>
      ) : null}

      <div className="admin-status-filters" role="group" aria-label="Filter notifications by status">
        {FILTERS.map((option) => (
          <button
            aria-pressed={filter === option}
            className="admin-status-filter"
            key={option}
            onClick={() => setFilter(option)}
            type="button"
          >
            {option}
            {option === 'Failed' && failedCount > 0 ? ` (${failedCount})` : ''}
          </button>
        ))}
      </div>

      {state === 'loading' ? <LoadingState label="Loading notifications…" compact /> : null}
      {state === 'error' ? (
        <ErrorState
          message={error}
          onRetry={() => void reload()}
          title="Notifications unavailable"
        />
      ) : null}

      {state === 'ready' ? (
        <div className="surface-card admin-panel">
          {visible.length === 0 ? (
            <EmptyState
              description="Notifications appear here when appointments are booked, cancelled or reassigned."
              title="Nothing to show yet"
            />
          ) : (
            <ul className="admin-notification-list">
              {visible.map((entry) => (
                <li className="admin-notification-row" key={entry.id}>
                  <span className="admin-notification-row__when">
                    {entry.createdAt ? formatAppointmentDate(entry.createdAt) : '—'}
                    <small>{entry.createdAt ? formatTime(entry.createdAt) : ''}</small>
                  </span>
                  <span className="admin-notification-row__type">{typeLabel(entry.type)}</span>
                  <span className="admin-notification-row__customer">
                    {entry.customerName || entry.customerEmail || 'Customer'}
                    {entry.customerEmail && entry.customerName ? (
                      <small>{entry.customerEmail}</small>
                    ) : null}
                  </span>
                  <span className="admin-notification-row__booking">
                    {entry.serviceName || 'Service'}
                    {entry.staffName ? <small>with {entry.staffName}</small> : null}
                  </span>
                  <span className="appointment-status" data-status={entry.status}>
                    {entry.status}
                  </span>
                  <span className="admin-notification-row__attempts">×{entry.attempts}</span>
                  {entry.status === 'failed' ? (
                    <button
                      className="admin-toggle"
                      disabled={busyId === entry.id}
                      onClick={() => void retry(entry.id)}
                      type="button"
                    >
                      {busyId === entry.id ? 'Retrying…' : 'Retry'}
                    </button>
                  ) : (
                    <span aria-hidden="true" className="admin-notification-row__spacer" />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
