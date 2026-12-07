import { Link } from 'react-router'
import { PageHeading } from '../components/ui/PageHeading'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useAdminServices } from '../hooks/useAdmin'
import { ADMIN_CACHE_KEYS, invalidateCached } from '../lib/adminCache'
import { adminSetServiceActive } from '../lib/adminApi'
import { errorMessage } from '../lib/catalogApi'
import { formatDuration, formatPrice } from '../lib/formatters'
import { useState } from 'react'

export function AdminServicesPage() {
  const { state, services, error, reload, setServices } = useAdminServices()
  const [busyId, setBusyId] = useState('')
  const [actionError, setActionError] = useState('')

  async function toggle(serviceId: string, isActive: boolean) {
    setBusyId(serviceId)
    setActionError('')
    try {
      const updated = await adminSetServiceActive(serviceId, isActive)
      setServices((current) =>
        current.map((entry) => (entry.id === updated.id ? updated : entry)),
      )
      invalidateCached(ADMIN_CACHE_KEYS.overview)
    } catch (cause) {
      setActionError(errorMessage(cause, 'That change could not be saved.'))
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="admin-services-page">
      <PageHeading
        eyebrow="STUDIO MENU"
        title="Services"
        description="Create services, adjust timings and pricing, and control what customers can book."
        action={
          <Link className="button button--primary button--small" to="/admin/services/new">
            New service
          </Link>
        }
      />

      {actionError ? (
        <p className="auth-message auth-message--error" role="alert">
          {actionError}
        </p>
      ) : null}

      {state === 'loading' ? <LoadingState label="Loading services…" compact /> : null}

      {state === 'error' ? (
        <ErrorState
          message={error}
          onRetry={() => void reload()}
          title="Services unavailable"
        />
      ) : null}

      {state === 'ready' ? (
        <div className="admin-service-list surface-card">
          {services.length === 0 ? (
            <p className="admin-empty">No services yet. Create the first one.</p>
          ) : null}
          {services.map((service) => (
            <div className="admin-service-row" key={service.id}>
              <img src={service.imageUrl} alt="" />
              <div className="admin-service-row__name">
                <span>{service.category}</span>
                <h2>
                  <Link to={`/admin/services/${service.id}`}>{service.name}</Link>
                </h2>
              </div>
              <span className="admin-service-row__duration">
                {formatDuration(service.durationMinutes)}
              </span>
              <strong>
                {formatPrice(service.price.amount, service.price.currencyCode)}
              </strong>
              <span
                className={`admin-service-row__active${service.active ? '' : ' admin-service-row__inactive'}`}
              >
                {service.active ? 'Active' : 'Inactive'}
              </span>
              <button
                className="admin-toggle"
                disabled={busyId === service.id}
                onClick={() => void toggle(service.id, !service.active)}
                type="button"
              >
                {busyId === service.id
                  ? 'Saving…'
                  : service.active
                    ? 'Deactivate'
                    : 'Activate'}
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
