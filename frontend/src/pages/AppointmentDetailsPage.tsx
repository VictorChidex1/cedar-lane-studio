import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import type { Appointment } from '../features/booking/types'
import { BookingApiError, cancelBooking, fetchAppointment } from '../lib/bookingApi'
import { errorMessage } from '../lib/catalogApi'
import {
  formatAppointmentDate,
  formatDuration,
  formatPrice,
  formatTime,
} from '../lib/formatters'

export function AppointmentDetailsPage() {
  const { appointmentId } = useParams()
  const [appointment, setAppointment] = useState<Appointment | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')

  useEffect(() => {
    if (!appointmentId) {
      setState('missing')
      return
    }

    let active = true
    setState('loading')
    setError('')

    fetchAppointment(appointmentId)
      .then((result) => {
        if (!active) return
        setAppointment(result)
        setState('ready')
      })
      .catch((cause) => {
        if (!active) return
        if (cause instanceof BookingApiError && cause.code === 'not-found') {
          setState('missing')
          return
        }
        setError(errorMessage(cause, 'We could not load this appointment.'))
        setState('error')
      })

    return () => {
      active = false
    }
  }, [appointmentId, reloadToken])

  async function handleCancel() {
    if (!appointment) return
    setCancelling(true)
    setCancelError('')

    try {
      await cancelBooking(appointment.id)
      setAppointment({ ...appointment, status: 'cancelled', canCancel: false })
      setConfirming(false)
    } catch (cause) {
      setCancelError(errorMessage(cause, 'We could not cancel this appointment.'))
    } finally {
      setCancelling(false)
    }
  }

  if (state === 'loading') {
    return (
      <div className="page-content">
        <LoadingState label="Loading appointment…" />
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className="page-content">
        <ErrorState
          message={error}
          onRetry={() => setReloadToken((token) => token + 1)}
          title="We couldn’t load this appointment"
        />
      </div>
    )
  }

  if (state === 'missing' || !appointment) {
    return (
      <div className="page-content">
        <p className="eyebrow">YOUR VISIT</p>
        <h1>Appointment not found</h1>
        <p className="page-heading__description">
          This appointment may belong to another account, or the link may be out of date.
        </p>
        <Link className="button button--primary" to="/appointments">
          Back to my appointments
        </Link>
      </div>
    )
  }

  const isPast = new Date(appointment.startAt).getTime() < Date.now()
  const statusKey =
    appointment.status === 'cancelled' ? 'cancelled' : isPast ? 'past' : 'confirmed'
  const statusText =
    statusKey === 'cancelled' ? 'Cancelled' : statusKey === 'past' ? 'Past' : 'Confirmed'

  return (
    <div className="page-content appointment-detail">
      <Link className="service-back-link" to="/appointments">
        ← All appointments
      </Link>

      <div className="appointment-detail__heading">
        <div>
          <p className="eyebrow">YOUR VISIT</p>
          <h1>{appointment.service.name}</h1>
          <p className="appointment-detail__when">
            {formatAppointmentDate(appointment.startAt, appointment.timeZone)} ·{' '}
            {formatTime(appointment.startAt, appointment.timeZone)}–
            {formatTime(appointment.endAt, appointment.timeZone)}
          </p>
        </div>
        <span className="appointment-status" data-status={statusKey}>
          {statusText}
        </span>
      </div>

      <section className="surface-card appointment-detail__card">
        <dl className="booking-confirmation__facts">
          <div>
            <dt>With</dt>
            <dd>
              {appointment.staff.name} · {appointment.staff.role}
            </dd>
          </div>
          <div>
            <dt>Duration</dt>
            <dd>{formatDuration(appointment.service.durationMinutes)}</dd>
          </div>
          <div>
            <dt>Price</dt>
            <dd>
              {formatPrice(
                appointment.service.price.amount,
                appointment.service.price.currencyCode,
              )}
            </dd>
          </div>
          <div>
            <dt>Cancellation</dt>
            <dd>
              {appointment.status !== 'confirmed' || isPast
                ? 'Not applicable'
                : appointment.canCancel
                  ? `Free until ${formatAppointmentDate(appointment.cancellationDeadline, appointment.timeZone)} · ${formatTime(appointment.cancellationDeadline, appointment.timeZone)}`
                  : `The free cancellation window closed on ${formatAppointmentDate(appointment.cancellationDeadline, appointment.timeZone)}`}
            </dd>
          </div>
        </dl>
      </section>

      {cancelError ? (
        <p className="auth-message auth-message--error" role="alert">
          {cancelError}
        </p>
      ) : null}

      {appointment.status === 'confirmed' && !isPast ? (
        appointment.canCancel ? (
          confirming ? (
            <section className="appointment-detail__confirm" aria-live="polite">
              <p>
                Cancel this appointment? The time will be released immediately.
              </p>
              <div className="appointment-detail__actions">
                <button
                  className="button button--primary"
                  disabled={cancelling}
                  onClick={() => void handleCancel()}
                  type="button"
                >
                  {cancelling ? 'Cancelling…' : 'Yes, cancel it'}
                </button>
                <button
                  className="button button--quiet"
                  disabled={cancelling}
                  onClick={() => setConfirming(false)}
                  type="button"
                >
                  Keep appointment
                </button>
              </div>
            </section>
          ) : (
            <div className="appointment-detail__actions">
              <button
                className="button button--quiet"
                onClick={() => setConfirming(true)}
                type="button"
              >
                Cancel appointment
              </button>
            </div>
          )
        ) : (
          <p className="appointment-detail__notice">
            This appointment is inside the cancellation window. Contact the
            studio if you need to change it.
          </p>
        )
      ) : null}
    </div>
  )
}
