import { Link } from 'react-router'
import { motion, MotionConfig } from 'framer-motion'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StatusPanel'
import type { Appointment } from '../features/booking/types'
import { useMyAppointments } from '../features/booking/useMyAppointments'
import { useServices } from '../hooks/useCatalog'
import { formatAppointmentDate, formatDuration, formatTime } from '../lib/formatters'

function statusLabel(appointment: Appointment) {
  if (appointment.status === 'cancelled') return 'Cancelled'
  if (new Date(appointment.startAt) < new Date()) return 'Past'
  return 'Confirmed'
}

type AppointmentCardProps = {
  appointment: Appointment
  catalogueImage?: string
  isNext?: boolean
  index: number
}

function AppointmentCard({
  appointment,
  catalogueImage,
  isNext = false,
  index,
}: AppointmentCardProps) {
  const status = statusLabel(appointment)
  // New bookings carry the image in their snapshot; older ones fall back to the
  // current catalogue entry.
  const image = appointment.service.imageUrl || catalogueImage || ''
  const alt = appointment.service.imageAlt || appointment.service.name

  return (
    <motion.article
      className={`appointment-card surface-card${isNext ? ' appointment-card--next' : ''}`}
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, delay: Math.min(index, 4) * 0.055, ease: 'easeOut' }}
    >
      {image ? (
        <img
          alt={alt}
          className="appointment-card__thumb"
          loading={isNext ? 'eager' : 'lazy'}
          src={image}
        />
      ) : (
        <span aria-hidden="true" className="appointment-card__thumb appointment-card__thumb--empty">
          ✳
        </span>
      )}
      <div className="appointment-card__main">
        {isNext ? <p className="appointment-card__overline">Your next visit</p> : null}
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
    </motion.article>
  )
}

export function AppointmentsPage() {
  const { state, appointments, error, reload } = useMyAppointments()
  const { services } = useServices()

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
  const previous = appointments
    .filter((appointment) => !upcoming.some((entry) => entry.id === appointment.id))
    .sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt))

  return (
    <MotionConfig reducedMotion="user">
      <div className="page-content appointment-list">
        <div className="page-heading appointment-list__page-heading">
          <div>
            <p className="eyebrow">YOUR CEDAR LANE</p>
            <h1>My appointments</h1>
            <p className="page-heading__description">
              Keep track of your upcoming visits and appointment history.
            </p>
          </div>
          {appointments.length > 0 ? (
            <Link className="button button--primary page-heading__action" to="/booking">
              Book a visit <span aria-hidden="true">↗</span>
            </Link>
          ) : null}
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
            <div
              aria-label="Appointment summary"
              className="appointment-list__summary"
              role="group"
            >
              <div>
                <span className="appointment-list__summary-count">{upcoming.length}</span>
                <span>{upcoming.length === 1 ? 'upcoming visit' : 'upcoming visits'}</span>
              </div>
              <div>
                <span className="appointment-list__summary-count">{previous.length}</span>
                <span>{previous.length === 1 ? 'history record' : 'history records'}</span>
              </div>
            </div>

            <section aria-labelledby="upcoming-heading" className="appointment-list__section">
              <div className="appointment-list__section-heading">
                <h2 className="appointment-list__heading" id="upcoming-heading">
                  Upcoming
                </h2>
                <p>Your next moment of care, all in one place.</p>
              </div>
              {upcoming.length > 0 ? (
                <div className="appointment-list__items">
                  {upcoming.map((appointment, index) => (
                    <AppointmentCard
                      appointment={appointment}
                      catalogueImage={services.find((s) => s.id === appointment.serviceId)?.imageUrl}
                      index={index}
                      isNext={index === 0}
                      key={appointment.id}
                    />
                  ))}
                </div>
              ) : (
                <p className="appointment-list__empty">
                  No upcoming visits. <Link className="text-link" to="/booking">Book one</Link>
                </p>
              )}
            </section>

            {previous.length > 0 ? (
              <section aria-labelledby="previous-heading" className="appointment-list__section appointment-list__section--history">
                <div className="appointment-list__section-heading">
                  <h2 className="appointment-list__heading" id="previous-heading">
                    Past and cancelled
                  </h2>
                  <p>Your Cedar Lane visit history.</p>
                </div>
                <div className="appointment-list__items">
                  {previous.map((appointment, index) => (
                    <AppointmentCard
                      appointment={appointment}
                      catalogueImage={services.find((s) => s.id === appointment.serviceId)?.imageUrl}
                      index={index}
                      key={appointment.id}
                    />
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </div>
    </MotionConfig>
  )
}
