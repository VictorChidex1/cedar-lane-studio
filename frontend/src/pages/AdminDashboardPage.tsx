import { Link } from 'react-router'
import { PageHeading } from '../components/ui/PageHeading'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useAdminOverview } from '../hooks/useAdmin'
import { formatTime } from '../lib/formatters'

export function AdminDashboardPage() {
  const { state, overview, error, reload } = useAdminOverview()

  if (state === 'loading') return <LoadingState label="Loading the studio overview…" />
  if (state === 'error' || !overview) {
    return (
      <ErrorState
        message={error || 'The overview is unavailable.'}
        onRetry={() => void reload()}
        title="Overview unavailable"
      />
    )
  }

  const stats = [
    { label: "Today's appointments", value: overview.counts.todayConfirmed },
    { label: 'Upcoming confirmed', value: overview.counts.upcomingConfirmed },
    { label: 'Active services', value: overview.counts.activeServices },
    { label: 'Active team members', value: overview.counts.activeStaff },
  ]

  return (
    <div className="admin-dashboard">
      <PageHeading
        eyebrow="STUDIO OVERVIEW"
        title="Good to see you"
        description={`Today is ${new Intl.DateTimeFormat('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          timeZone: overview.timeZone,
        }).format(new Date(`${overview.date}T12:00:00`))}.`}
      />

      <div className="admin-stat-grid">
        {stats.map((stat) => (
          <article className="admin-stat surface-card" key={stat.label}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </article>
        ))}
      </div>

      <section className="surface-card admin-panel" aria-labelledby="today-heading">
        <div className="admin-panel__header">
          <h2 id="today-heading">Today’s schedule</h2>
          <Link className="text-link" to="/admin/appointments">
            All appointments
          </Link>
        </div>

        {overview.today.length === 0 ? (
          <p className="admin-empty">No appointments are booked for today.</p>
        ) : (
          <ul className="admin-schedule">
            {overview.today.map((entry) => (
              <li className="admin-schedule__row" key={entry.id}>
                <span className="admin-schedule__time">
                  {formatTime(entry.startAt, overview.timeZone)}
                </span>
                <span className="admin-schedule__service">{entry.serviceName}</span>
                <span className="admin-schedule__staff">{entry.staffName}</span>
                <span
                  className="appointment-status"
                  data-status={entry.status === 'confirmed' ? 'confirmed' : entry.status}
                >
                  {entry.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
