import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeading } from '../components/ui/PageHeading'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useAdminAppointments, useAdminStaff } from '../hooks/useAdmin'
import { formatAppointmentDate, formatTime } from '../lib/formatters'

function dateKey(offsetDays: number) {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toISOString().slice(0, 10)
}

export function AdminAppointmentsPage() {
  const [fromDate, setFromDate] = useState(dateKey(0))
  const [toDate, setToDate] = useState(dateKey(13))
  const [staffId, setStaffId] = useState('')
  const [status, setStatus] = useState('')

  const { state, appointments, error, reload } = useAdminAppointments({
    fromDate,
    toDate,
    staffId: staffId || undefined,
    status: status || undefined,
  })
  const { staff } = useAdminStaff()

  return (
    <div className="admin-appointments-page">
      <PageHeading
        eyebrow="BOOKING OPERATIONS"
        title="Appointments"
        description="Review appointments across the studio and manage cancellations or staff changes."
      />

      <div className="admin-filters surface-card">
        <div>
          <label htmlFor="appointments-from">From</label>
          <input
            id="appointments-from"
            onChange={(event) => setFromDate(event.target.value)}
            type="date"
            value={fromDate}
          />
        </div>
        <div>
          <label htmlFor="appointments-to">To</label>
          <input
            id="appointments-to"
            onChange={(event) => setToDate(event.target.value)}
            type="date"
            value={toDate}
          />
        </div>
        <div>
          <label htmlFor="appointments-staff">Team member</label>
          <select
            id="appointments-staff"
            onChange={(event) => setStaffId(event.target.value)}
            value={staffId}
          >
            <option value="">Everyone</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>{member.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="appointments-status">Status</label>
          <select
            id="appointments-status"
            onChange={(event) => setStatus(event.target.value)}
            value={status}
          >
            <option value="">All</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {state === 'loading' ? <LoadingState label="Loading appointments…" compact /> : null}
      {state === 'error' ? (
        <ErrorState message={error} onRetry={() => void reload()} title="Appointments unavailable" />
      ) : null}

      {state === 'ready' ? (
        <div className="surface-card admin-panel">
          <div className="admin-panel__header">
            <h2>Appointments</h2>
            <span className="admin-panel__hint">{appointments.length} shown</span>
          </div>

          {appointments.length === 0 ? (
            <p className="admin-empty">No appointments match these filters.</p>
          ) : (
            <ul className="admin-appointment-list">
              {appointments.map((entry) => (
                <li className="admin-appointment-row" key={entry.id}>
                  <span className="admin-appointment-row__when">
                    {formatAppointmentDate(entry.startAt, entry.timeZone)}
                    <small>
                      {formatTime(entry.startAt, entry.timeZone)}–
                      {formatTime(entry.endAt, entry.timeZone)}
                    </small>
                  </span>
                  <span className="admin-appointment-row__service">{entry.serviceName}</span>
                  <span className="admin-appointment-row__staff">{entry.staffName}</span>
                  <span className="appointment-status" data-status={entry.status}>
                    {entry.status}
                  </span>
                  <Link className="text-link" to={`/admin/appointments/${entry.id}`}>
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
