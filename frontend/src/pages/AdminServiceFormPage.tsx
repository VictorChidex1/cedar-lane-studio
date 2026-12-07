import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PageHeading } from '../components/ui/PageHeading'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useAdminServices } from '../hooks/useAdmin'
import { adminSaveService, type ServiceInput } from '../lib/adminApi'
import { errorMessage } from '../lib/catalogApi'
import { ADMIN_CACHE_KEYS, invalidateCached } from '../lib/adminCache'

const categories = ['Hair', 'Beauty', 'Wellbeing']

type FormState = {
  name: string
  category: string
  description: string
  durationMinutes: string
  priceAmount: string
  currencyCode: string
  imageUrl: string
  imageAlt: string
  featured: boolean
  isActive: boolean
}

const emptyForm: FormState = {
  name: '',
  category: 'Hair',
  description: '',
  durationMinutes: '60',
  priceAmount: '0',
  currencyCode: 'USD',
  imageUrl: '/services/',
  imageAlt: '',
  featured: false,
  isActive: true,
}

export function AdminServiceFormPage() {
  const { serviceId } = useParams()
  const navigate = useNavigate()
  const { state, services, error, reload } = useAdminServices()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const existing = serviceId ? services.find((service) => service.id === serviceId) : undefined

  useEffect(() => {
    if (!existing) return
    setForm({
      name: existing.name,
      category: existing.category,
      description: existing.description,
      durationMinutes: String(existing.durationMinutes),
      priceAmount: String(existing.price.amount),
      currencyCode: existing.price.currencyCode,
      imageUrl: existing.imageUrl,
      imageAlt: existing.imageAlt,
      featured: existing.featured,
      isActive: existing.active,
    })
  }, [existing])

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setSaveError('')

    const input: ServiceInput = {
      id: serviceId,
      name: form.name,
      category: form.category,
      description: form.description,
      durationMinutes: Number(form.durationMinutes),
      priceAmount: Number(form.priceAmount),
      currencyCode: form.currencyCode,
      imageUrl: form.imageUrl,
      imageAlt: form.imageAlt,
      featured: form.featured,
      isActive: form.isActive,
    }

    try {
      await adminSaveService(input)
      invalidateCached(ADMIN_CACHE_KEYS.services, ADMIN_CACHE_KEYS.overview)
      navigate('/admin/services', { replace: true })
    } catch (cause) {
      setSaveError(errorMessage(cause, 'That service could not be saved.'))
    } finally {
      setSaving(false)
    }
  }

  if (state === 'loading') return <LoadingState label="Loading the service…" />
  if (state === 'error') {
    return <ErrorState message={error} onRetry={() => void reload()} title="Service unavailable" />
  }
  if (serviceId && !existing) {
    return (
      <div className="admin-form-page">
        <h1>Service not found</h1>
        <Link className="text-link" to="/admin/services">Back to services</Link>
      </div>
    )
  }

  return (
    <div className="admin-form-page">
      <PageHeading
        eyebrow="STUDIO MENU"
        title={serviceId ? 'Edit service' : 'New service'}
        description="Timings use 15-minute steps. The web address is created from the name and stays fixed afterwards."
      />

      {saveError ? (
        <p className="auth-message auth-message--error" role="alert">{saveError}</p>
      ) : null}

      <form className="admin-form surface-card" onSubmit={handleSubmit}>
        <label htmlFor="service-name">Name</label>
        <input
          id="service-name"
          maxLength={80}
          onChange={(event) => update('name', event.target.value)}
          required
          value={form.name}
        />

        <label htmlFor="service-category">Category</label>
        <select
          id="service-category"
          onChange={(event) => update('category', event.target.value)}
          value={form.category}
        >
          {categories.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>

        <label htmlFor="service-description">Description</label>
        <textarea
          id="service-description"
          maxLength={600}
          onChange={(event) => update('description', event.target.value)}
          required
          rows={4}
          value={form.description}
        />

        <div className="admin-form__row">
          <div>
            <label htmlFor="service-duration">Duration (minutes)</label>
            <input
              id="service-duration"
              min={15}
              max={480}
              onChange={(event) => update('durationMinutes', event.target.value)}
              required
              step={15}
              type="number"
              value={form.durationMinutes}
            />
          </div>
          <div>
            <label htmlFor="service-price">Price</label>
            <input
              id="service-price"
              min={0}
              onChange={(event) => update('priceAmount', event.target.value)}
              required
              step="0.01"
              type="number"
              value={form.priceAmount}
            />
          </div>
          <div>
            <label htmlFor="service-currency">Currency</label>
            <input
              id="service-currency"
              maxLength={3}
              onChange={(event) => update('currencyCode', event.target.value.toUpperCase())}
              required
              value={form.currencyCode}
            />
          </div>
        </div>

        <label htmlFor="service-image">Image path</label>
        <input
          id="service-image"
          onChange={(event) => update('imageUrl', event.target.value)}
          required
          value={form.imageUrl}
        />

        <label htmlFor="service-image-alt">Image description</label>
        <input
          id="service-image-alt"
          maxLength={160}
          onChange={(event) => update('imageAlt', event.target.value)}
          value={form.imageAlt}
        />

        <div className="admin-form__checks">
          <label className="admin-check">
            <input
              checked={form.featured}
              onChange={(event) => update('featured', event.target.checked)}
              type="checkbox"
            />
            Featured on the homepage
          </label>
          <label className="admin-check">
            <input
              checked={form.isActive}
              onChange={(event) => update('isActive', event.target.checked)}
              type="checkbox"
            />
            Active and bookable
          </label>
        </div>

        <div className="admin-form__actions">
          <button className="button button--primary" disabled={saving} type="submit">
            {saving ? 'Saving…' : serviceId ? 'Save changes' : 'Create service'}
          </button>
          <Link className="text-link" to="/admin/services">Cancel</Link>
        </div>
      </form>
    </div>
  )
}
