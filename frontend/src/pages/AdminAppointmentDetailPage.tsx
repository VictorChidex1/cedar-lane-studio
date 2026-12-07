import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useAdminStaff } from '../hooks/useAdmin'
import {
  fetchAdminAppointment,
  fetchAdminNotifications,
  reassignAdminAppointment,
  type AdminAppointment,
  type AdminNotification,
} from '../lib/adminApi'
import { invalidateCachedPrefix } from '../lib/adminCache'
import { errorMessage } from '../lib/catalogApi'
import { cancelBooking } from '../lib/bookingApi'
import {
  formatAppointmentDate,
  formatDuration,
  formatPrice,
  formatTime,
} from '../lib/formatters'

export function AdminAppointmentDetailPage() {
  const { appointmentId } = useParams()
  const [appointment, setAppointment] = useState<AdminAppointment | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const [reassignTo, setReassignTo] = useState('')
  const { staff } = useAdminStaff()
  const [notification, setNotification] = useState<AdminNotification | null>(null)

  useEffect(() => {
    let active = true
    if (!appointmentId) {
      setState('error')
      setError('No appointment was selected.')
      return
    }
    fetchAdminAppointment(appointmentId)
      .then((result) => {
        if (!active) return
        setAppointment(result)
        setState('ready')
      })
      .catch((cause) => {
        if (!active) return
        setError(errorMessage(cause, 'That appointment could not be loaded.'))
        setState('error')
      })
    return () => {
      active = false
    }
  }, [appointmentId])

  useEffect(() => {
    if (!appointmentId) return

    let active = true
    fetchAdminNotifications(appointmentId)
      .then((list) => {
        if (active) setNotification(list[0] ?? null)
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [appointmentId, appointment?.status, appointment?.staffId])

  function refreshCaches() {
    invalidateCachedPrefix('admin:appointments:')
    invalidateCachedPrefix('admin:overview')
  }

  async function handleCancel() {
    if (!appointment) return
    setBusy(true)
    setActionError('')
    try {
      await cancelBooking(appointment.id)
      setAppointment(await fetchAdminAppointment(appointment.id))
      setConfirmingCancel(false)
      refreshCaches()
    } catch (cause) {
      setActionError(errorMessage(cause, 'That appointment could not be cancelled.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleReassign() {
    if (!appointment || !reassignTo) return
    setBusy(true)
    setActionError('')
    try {
      await reassignAdminAppointment(appointment.id, reassignTo)
      // The callable returns the customer DTO; re-read the admin shape so the
      // detail card (staffName, customerPhone, …) stays complete.
      setAppointment(await fetchAdminAppointment(appointment.id))
      setReassignTo('')
      refreshCaches()
    } catch (cause) {
      setActionError(errorMessage(cause, 'That appointment could not be reassigned.'))
    } finally {
      setBusy(false)
    }
  }

  if (state === 'loading') {
    return (
      <div className="page-content">
        <LoadingState label="Loading appointment…" />
      </div>
    )
  }

  if (state === 'error' || !appointment) {
    return (
      <div className="page-content">
        <ErrorState message={error} title="Appointment unavailable" />
        <Link className="text-link" to="/admin/appointments">Back to appointments</Link>
      </div>
    )
  }

  const isPast = new Date(appointment.startAt).getTime() < Date.now()
  const eligible = staff.filter(
    (member) =>
      member.id !== appointment.staffId &&
      member.active &&
      member.bookable &&
      member.serviceIds.includes(appointment.serviceId),
  )

  return (
    <div className="admin-appointment-detail">
      <Link className="service-back-link" to="/admin/appointments">
        ← All appointments
      </Link>

      <div className="appointment-detail__heading">
        <div>
          <p className="eyebrow">BOOKING OPERATIONS</p>
          <h1>{appointment.serviceName}</h1>
          <p className="appointment-detail__when">
            {formatAppointmentDate(appointment.startAt, appointment.timeZone)} ·{' '}
            {formatTime(appointment.startAt, appointment.timeZone)}–
            {formatTime(appointment.endAt, appointment.timeZone)}
          </p>
        </div>
        <span className="appointment-status" data-status={appointment.status}>
          {appointment.status}
        </span>
      </div>

      {actionError ? (
        <p className="auth-message auth-message--error" role="alert">{actionError}</p>
      ) : null}

      <section className="surface-card appointment-detail__card">
        <dl className="booking-confirmation__facts">
          <div>
            <dt>Team member</dt>
            <dd>{appointment.staffName}</dd>
          </div>
          <div>
            <dt>Duration</dt>
            <dd>{formatDuration(appointment.durationMinutes)}</dd>
          </div>
          <div>
            <dt>Price</dt>
            <dd>{formatPrice(appointment.price.amount, appointment.price.currencyCode)}</dd>
          </div>
          <div>
            <dt>Customer</dt>
            <dd>
              {appointment.customerName || appointment.customerId}
              {appointment.customerEmail ? ` · ${appointment.customerEmail}` : ''}
            </dd>
          </div>
          {appointment.customerPhone ? (
            <div>
              <dt>Phone</dt>
              <dd>{appointment.customerPhone}</dd>
            </div>
          ) : null}
          {appointment.cancelledAt ? (
            <div>
              <dt>Cancelled</dt>
              <dd>{formatAppointmentDate(appointment.cancelledAt, appointment.timeZone)}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section className="surface-card admin-panel" aria-labelledby="notification-heading">
        <div className="admin-panel__header">
          <h2 id="notification-heading">Notification</h2>
        </div>
        {notification ? (
          <p className="admin-inline-note">
            {notification.type.replaceAll('_', ' ')} ·{' '}
            <span className="appointment-status" data-status={notification.status}>
              {notification.status}
            </span>{' '}
            · attempts {notification.attempts}
            {notification.lastError ? ` · ${notification.lastError}` : ''}
          </p>
        ) : (
          <p className="admin-empty">No notification has been queued for this appointment.</p>
        )}
      </section>

      {appointment.status === 'confirmed' ? (
        <>
          <section className="surface-card admin-panel" aria-labelledby="reassign-heading">
            <div className="admin-panel__header">
              <h2 id="reassign-heading">Reassign team member</h2>
            </div>
            {isPast ? (
              <p className="admin-empty">Past appointments cannot be reassigned.</p>
            ) : eligible.length === 0 ? (
              <p className="admin-empty">No other qualified team member is available for this service.</p>
            ) : (
              <div className="admin-inline-actions">
                <select
                  aria-label="New team member"
                  onChange={(event) => setReassignTo(event.target.value)}
                  value={reassignTo}
                >
                  <option value="">Choose a team member…</option>
                  {eligible.map((member) => (
                    <option key={member.id} value={member.id}>{member.name}</option>
                  ))}
                </select>
                <button
                  className="button button--primary"
                  disabled={busy || !reassignTo}
                  onClick={() => void handleReassign()}
                  type="button"
                >
                  {busy ? 'Saving…' : 'Reassign'}
                </button>
              </div>
            )}
          </section>

          <section className="surface-card admin-panel" aria-labelledby="cancel-heading">
            <div className="admin-panel__header">
              <h2 id="cancel-heading">Cancel appointment</h2>
              <span className="admin-panel__hint">Administrators can cancel inside the 24-hour window.</span>
            </div>
            {confirmingCancel ? (
              <div className="admin-inline-actions">
                <p className="admin-empty">Cancel this appointment and release its slot?</p>
                <button
                  className="button button--primary"
                  disabled={busy}
                  onClick={() => void handleCancel()}
                  type="button"
                >
                  {busy ? 'Cancelling…' : 'Yes, cancel it'}
                </button>
                <button
                  className="button button--quiet"
                  disabled={busy}
                  onClick={() => setConfirmingCancel(false)}
                  type="button"
                >
                  Keep appointment
                </button>
              </div>
            ) : (
              <div className="admin-inline-actions">
                <button
                  className="button button--quiet"
                  onClick={() => setConfirmingCancel(true)}
                  type="button"
                >
                  Cancel appointment
                </button>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  )
}
