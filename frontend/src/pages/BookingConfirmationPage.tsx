import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import type { Appointment } from '../features/booking/types'
import { fetchMyAppointments } from '../lib/bookingApi'
import { formatAppointmentDate, formatDuration, formatPrice, formatTime } from '../lib/formatters'

type ViewState = 'loading' | 'ready' | 'missing' | 'error'

export function BookingConfirmationPage() {
  const { appointmentId } = useParams()
  const location = useLocation()
  const passed = (location.state as { appointment?: Appointment } | null)?.appointment
  const [appointment, setAppointment] = useState<Appointment | null>(passed ?? null)
  const [state, setState] = useState<ViewState>(passed ? 'ready' : 'loading')

  useEffect(() => {
    if (passed) return
    let active = true

    fetchMyAppointments()
      .then((appointments) => {
        if (!active) return
        const found = appointments.find((entry) => entry.id === appointmentId)
        if (found) {
          setAppointment(found)
          setState('ready')
        } else {
          setState('missing')
        }
      })
      .catch(() => {
        if (active) setState('error')
      })

    return () => {
      active = false
    }
  }, [appointmentId, passed])

  if (state === 'loading') {
    return (
      <div className="page-content">
        <LoadingState label="Loading your booking…" />
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className="page-content">
        <ErrorState
          message="We could not load this booking."
          title="Booking unavailable"
        />
      </div>
    )
  }

  if (state === 'missing' || !appointment) {
    return (
      <div className="page-content booking-confirmation">
        <h1>We couldn’t find that booking</h1>
        <p className="booking-confirmation__lead">
          The appointment may belong to another account, or the link may be out of date.
        </p>
        <Link className="button button--primary" to="/appointments">
          View my appointments
        </Link>
      </div>
    )
  }

  return (
    <div className="page-content booking-confirmation">
      <p className="eyebrow">BOOKING CONFIRMED</p>
      <h1>You’re booked in.</h1>
      <p className="booking-confirmation__lead">
        We’ve reserved your appointment. A notification will follow once the
        notification worker is enabled.
      </p>

      <section className="surface-card booking-confirmation__card">
        <h2>{appointment.service.name}</h2>
        <dl className="booking-confirmation__facts">
          <div>
            <dt>When</dt>
            <dd>
              {formatAppointmentDate(appointment.startAt, appointment.timeZone)} ·{' '}
              {formatTime(appointment.startAt, appointment.timeZone)}–{formatTime(appointment.endAt, appointment.timeZone)}
            </dd>
          </div>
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
        </dl>
      </section>

      <div className="booking-confirmation__actions">
        <Link className="button button--primary" to="/appointments">
          View my appointments
        </Link>
        <Link className="text-link" to="/booking">
          Book another visit
        </Link>
      </div>
    </div>
  )
}
