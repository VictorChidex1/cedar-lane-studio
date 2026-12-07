import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PageHeading } from '../components/ui/PageHeading'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useAdminServices, useAdminStaff } from '../hooks/useAdmin'
import { adminSaveStaff, type StaffInput } from '../lib/adminApi'
import { errorMessage } from '../lib/catalogApi'
import { ADMIN_CACHE_KEYS, invalidateCached } from '../lib/adminCache'

type FormState = {
  name: string
  role: string
  specialties: string
  bio: string
  imageUrl: string
  serviceIds: string[]
  isActive: boolean
  bookable: boolean
}

const emptyForm: FormState = {
  name: '',
  role: '',
  specialties: '',
  bio: '',
  imageUrl: '/team/',
  serviceIds: [],
  isActive: true,
  bookable: true,
}

export function AdminStaffFormPage() {
  const { staffId } = useParams()
  const navigate = useNavigate()
  const { state, staff, error, reload } = useAdminStaff()
  const { services } = useAdminServices()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const existing = staffId ? staff.find((member) => member.id === staffId) : undefined

  useEffect(() => {
    if (!existing) return
    setForm({
      name: existing.name,
      role: existing.role,
      specialties: existing.specialties.join(', '),
      bio: existing.bio,
      imageUrl: existing.imageUrl,
      serviceIds: existing.serviceIds,
      isActive: existing.active,
      bookable: existing.bookable,
    })
  }, [existing])

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function toggleService(serviceId: string) {
    setForm((current) => ({
      ...current,
      serviceIds: current.serviceIds.includes(serviceId)
        ? current.serviceIds.filter((id) => id !== serviceId)
        : [...current.serviceIds, serviceId],
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setSaveError('')

    const input: StaffInput = {
      id: staffId,
      name: form.name,
      role: form.role,
      specialties: form.specialties
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      bio: form.bio,
      imageUrl: form.imageUrl,
      serviceIds: form.serviceIds,
      isActive: form.isActive,
      bookable: form.bookable,
    }

    try {
      await adminSaveStaff(input)
      invalidateCached(ADMIN_CACHE_KEYS.staff, ADMIN_CACHE_KEYS.overview)
      navigate('/admin/staff', { replace: true })
    } catch (cause) {
      setSaveError(errorMessage(cause, 'That team member could not be saved.'))
    } finally {
      setSaving(false)
    }
  }

  if (state === 'loading') return <LoadingState label="Loading the team…" />
  if (state === 'error') {
    return <ErrorState message={error} onRetry={() => void reload()} title="Team unavailable" />
  }
  if (staffId && !existing) {
    return (
      <div className="admin-form-page">
        <h1>Team member not found</h1>
        <Link className="text-link" to="/admin/staff">Back to staff</Link>
      </div>
    )
  }

  return (
    <div className="admin-form-page">
      <PageHeading
        eyebrow="YOUR TEAM"
        title={staffId ? 'Edit team member' : 'Add team member'}
        description={
          staffId
            ? 'Update the profile and the services this member is qualified to deliver.'
            : 'New members start with Monday–Friday, 09:00–17:00 working hours.'
        }
      />

      {saveError ? (
        <p className="auth-message auth-message--error" role="alert">{saveError}</p>
      ) : null}

      <form className="admin-form surface-card" onSubmit={handleSubmit}>
        <label htmlFor="staff-name">Name</label>
        <input
          id="staff-name"
          maxLength={60}
          onChange={(event) => update('name', event.target.value)}
          required
          value={form.name}
        />

        <label htmlFor="staff-role">Role</label>
        <input
          id="staff-role"
          maxLength={60}
          onChange={(event) => update('role', event.target.value)}
          required
          value={form.role}
        />

        <label htmlFor="staff-specialties">Specialties (comma separated)</label>
        <input
          id="staff-specialties"
          onChange={(event) => update('specialties', event.target.value)}
          value={form.specialties}
        />

        <label htmlFor="staff-bio">Short bio</label>
        <textarea
          id="staff-bio"
          maxLength={400}
          onChange={(event) => update('bio', event.target.value)}
          rows={3}
          value={form.bio}
        />

        <label htmlFor="staff-image">Image path</label>
        <input
          id="staff-image"
          onChange={(event) => update('imageUrl', event.target.value)}
          value={form.imageUrl}
        />

        <fieldset className="admin-services-fieldset">
          <legend>Qualified services</legend>
          {services.length === 0 ? (
            <p className="admin-empty">No services exist yet.</p>
          ) : (
            <div className="admin-service-choices">
              {services.map((service) => (
                <label className="admin-check" key={service.id}>
                  <input
                    checked={form.serviceIds.includes(service.id)}
                    onChange={() => toggleService(service.id)}
                    type="checkbox"
                  />
                  {service.name}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <div className="admin-form__checks">
          <label className="admin-check">
            <input
              checked={form.bookable}
              onChange={(event) => update('bookable', event.target.checked)}
              type="checkbox"
            />
            Available for booking
          </label>
          <label className="admin-check">
            <input
              checked={form.isActive}
              onChange={(event) => update('isActive', event.target.checked)}
              type="checkbox"
            />
            Active
          </label>
        </div>

        <div className="admin-form__actions">
          <button className="button button--primary" disabled={saving} type="submit">
            {saving ? 'Saving…' : staffId ? 'Save changes' : 'Add team member'}
          </button>
          <Link className="text-link" to="/admin/staff">Cancel</Link>
        </div>
      </form>
    </div>
  )
}
