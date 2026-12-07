import { Link } from 'react-router'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StatusPanel'
import type { Appointment } from '../features/booking/types'
import { useMyAppointments } from '../features/booking/useMyAppointments'
import { formatAppointmentDate, formatDuration, formatTime } from '../lib/formatters'

function statusLabel(appointment: Appointment) {
  if (appointment.status === 'cancelled') return 'Cancelled'
  if (new Date(appointment.startAt) < new Date()) return 'Past'
  return 'Confirmed'
}

function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const status = statusLabel(appointment)

  return (
    <article className="appointment-card surface-card">
      <div className="appointment-card__main">
        <p className="appointment-card__date">
          {formatAppointmentDate(appointment.startAt, appointment.timeZone)}
        </p>
        <h2>{appointment.service.name}</h2>
        <p className="appointment-card__meta">
          {formatTime(appointment.startAt, appointment.timeZone)}–{formatTime(appointment.endAt, appointment.timeZone)} ·{' '}
          {formatDuration(appointment.service.durationMinutes)} · with{' '}
          {appointment.staff.name}
        </p>
      </div>
      <div className="appointment-card__side">
        <span
          className="appointment-status"
          data-status={status.toLowerCase()}
        >
          {status}
        </span>
        <Link
          className="text-link"
          to={`/appointments/${appointment.id}`}
        >
          View details
        </Link>
      </div>
    </article>
  )
}

export function AppointmentsPage() {
  const { state, appointments, error, reload } = useMyAppointments()

  if (state === 'loading') {
    return (
      <div className="page-content">
        <LoadingState label="Loading your appointments…" />
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className="page-content">
        <ErrorState
          message={error}
          onRetry={() => void reload()}
          title="We couldn’t load your appointments"
        />
      </div>
    )
  }

  const now = Date.now()
  const upcoming = appointments
    .filter(
      (appointment) =>
        appointment.status === 'confirmed' &&
        new Date(appointment.startAt).getTime() >= now,
    )
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))
  const previous = appointments.filter(
    (appointment) => !upcoming.some((entry) => entry.id === appointment.id),
  )

  return (
    <div className="page-content appointment-list">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR CEDAR LANE</p>
          <h1>My appointments</h1>
          <p className="page-heading__description">
            Keep track of your upcoming visits and appointment history.
          </p>
        </div>
      </div>

      {appointments.length === 0 ? (
        <section className="surface-card">
          <EmptyState
            action={
              <Link className="button button--primary" to="/booking">
                Book an appointment <span aria-hidden="true">↗</span>
              </Link>
            }
            description="You don’t have any appointments yet. When you book with Cedar Lane, your visit will appear here."
            title="Your next visit starts here"
          />
        </section>
      ) : (
        <>
          <section aria-labelledby="upcoming-heading">
            <h2 className="appointment-list__heading" id="upcoming-heading">
              Upcoming
            </h2>
            {upcoming.length > 0 ? (
              <div className="appointment-list__items">
                {upcoming.map((appointment) => (
                  <AppointmentCard appointment={appointment} key={appointment.id} />
                ))}
              </div>
            ) : (
              <p className="appointment-list__empty">
                No upcoming visits. <Link className="text-link" to="/booking">Book one</Link>
              </p>
            )}
          </section>

          {previous.length > 0 ? (
            <section aria-labelledby="previous-heading">
              <h2 className="appointment-list__heading" id="previous-heading">
                Past and cancelled
              </h2>
              <div className="appointment-list__items">
                {previous.map((appointment) => (
                  <AppointmentCard appointment={appointment} key={appointment.id} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  )
}
