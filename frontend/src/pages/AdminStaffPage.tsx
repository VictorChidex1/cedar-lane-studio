import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeading } from '../components/ui/PageHeading'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useAdminServices, useAdminStaff } from '../hooks/useAdmin'
import { ADMIN_CACHE_KEYS, invalidateCached } from '../lib/adminCache'
import { adminSetStaffActive } from '../lib/adminApi'
import { errorMessage } from '../lib/catalogApi'

export function AdminStaffPage() {
  const { state, staff, error, reload, setStaff } = useAdminStaff()
  const { services } = useAdminServices()
  const [busyId, setBusyId] = useState('')
  const [actionError, setActionError] = useState('')

  const serviceNameById = new Map(services.map((service) => [service.id, service.name]))
  const covered = new Set(staff.flatMap((member) => member.serviceIds))
  const uncovered = services.filter((service) => !covered.has(service.id))

  async function toggle(staffId: string, isActive: boolean) {
    setBusyId(staffId)
    setActionError('')
    try {
      const updated = await adminSetStaffActive(staffId, isActive)
      setStaff((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)))
      invalidateCached(ADMIN_CACHE_KEYS.overview)
    } catch (cause) {
      setActionError(errorMessage(cause, 'That change could not be saved.'))
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="admin-staff-page">
      <PageHeading
        eyebrow="YOUR TEAM"
        title="Staff"
        description="Manage the team and the services each person is qualified to deliver."
        action={
          <Link className="button button--primary button--small" to="/admin/staff/new">
            Add team member
          </Link>
        }
      />

      {actionError ? (
        <p className="auth-message auth-message--error" role="alert">{actionError}</p>
      ) : null}

      {state === 'loading' ? <LoadingState label="Loading the team…" compact /> : null}

      {state === 'error' ? (
        <ErrorState message={error} onRetry={() => void reload()} title="Team unavailable" />
      ) : null}

      {state === 'ready' ? (
        <>
          <div className="admin-staff-grid">
            {staff.map((member) => (
              <article className="admin-staff-card surface-card" key={member.id}>
                <div className="admin-staff-card__head">
                  <img src={member.imageUrl} alt="" />
                  <div>
                    <h2><Link to={`/admin/staff/${member.id}`}>{member.name}</Link></h2>
                    <p>{member.role}</p>
                  </div>
                  <span
                    className="appointment-status"
                    data-status={member.active ? 'confirmed' : 'cancelled'}
                  >
                    {member.active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="admin-staff-card__services">
                  <span>Qualified for</span>
                  {member.serviceIds.length === 0 ? (
                    <p className="admin-empty">No services — this member cannot be booked.</p>
                  ) : (
                    <ul>
                      {member.serviceIds.map((serviceId) => (
                        <li key={serviceId}>
                          {serviceNameById.get(serviceId) ?? serviceId}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="admin-staff-card__actions">
                  <button
                    className="admin-toggle"
                    disabled={busyId === member.id}
                    onClick={() => void toggle(member.id, !member.active)}
                    type="button"
                  >
                    {busyId === member.id ? 'Saving…' : member.active ? 'Deactivate' : 'Activate'}
                  </button>
                  <Link className="text-link" to={`/admin/staff/${member.id}`}>
                    Edit
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <section className="surface-card admin-panel" aria-labelledby="coverage-heading">
            <div className="admin-panel__header">
              <h2 id="coverage-heading">Qualification coverage</h2>
              <span className="admin-panel__hint">
                {uncovered.length === 0
                  ? 'Every active service has at least one qualified team member.'
                  : `${uncovered.length} service${uncovered.length === 1 ? '' : 's'} with nobody qualified`}
              </span>
            </div>

            {uncovered.length > 0 ? (
              <ul className="admin-coverage">
                {uncovered.map((service) => (
                  <li key={service.id}>{service.name}</li>
                ))}
              </ul>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  )
}
