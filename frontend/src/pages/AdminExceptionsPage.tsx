import { useState, type FormEvent } from 'react'
import { PageHeading } from '../components/ui/PageHeading'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useAdminExceptions, useAdminStaff } from '../hooks/useAdmin'
import {
  deleteAdminException,
  EXCEPTION_TYPES,
  saveAdminExceptions,
  type AdminException,
} from '../lib/adminApi'
import { errorMessage } from '../lib/catalogApi'

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

export function AdminExceptionsPage() {
  const { state, exceptions, error, reload, setExceptions } = useAdminExceptions()
  const { staff } = useAdminStaff()

  const [staffId, setStaffId] = useState('')
  const [type, setType] = useState<string>(EXCEPTION_TYPES[0])
  const [fromDate, setFromDate] = useState(todayKey())
  const [toDate, setToDate] = useState(todayKey())
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirmingId, setConfirmingId] = useState('')

  const effectiveStaffId = staffId || staff[0]?.id || ''

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setActionError('')
    try {
      const created = await saveAdminExceptions({
        staffId: effectiveStaffId,
        type,
        fromDate,
        toDate: toDate || fromDate,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
      })
      setExceptions((current) => [...current, ...created])
    } catch (cause) {
      setActionError(errorMessage(cause, 'That exception could not be saved.'))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(exception: AdminException) {
    setActionError('')
    try {
      await deleteAdminException(exception.id)
      setExceptions((current) => current.filter((entry) => entry.id !== exception.id))
      setConfirmingId('')
    } catch (cause) {
      setActionError(errorMessage(cause, 'That exception could not be removed.'))
    }
  }

  return (
    <div className="admin-exceptions-page">
      <PageHeading
        eyebrow="AVAILABILITY"
        title="Schedule exceptions"
        description="Holidays, sickness and one-off changes. A full day with no times blocks the whole day."
      />

      {actionError ? (
        <p className="auth-message auth-message--error" role="alert">{actionError}</p>
      ) : null}

      <form className="admin-form surface-card" onSubmit={handleSubmit}>
        <div className="admin-form__row">
          <div>
            <label htmlFor="exception-staff">Team member</label>
            <select
              id="exception-staff"
              onChange={(event) => setStaffId(event.target.value)}
              required
              value={effectiveStaffId}
            >
              {staff.map((member) => (
                <option key={member.id} value={member.id}>{member.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="exception-type">Type</label>
            <select
              id="exception-type"
              onChange={(event) => setType(event.target.value)}
              value={type}
            >
              {EXCEPTION_TYPES.map((option) => (
                <option key={option} value={option}>
                  {option.replaceAll('-', ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="admin-form__row">
          <div>
            <label htmlFor="exception-from">From</label>
            <input
              id="exception-from"
              onChange={(event) => setFromDate(event.target.value)}
              required
              type="date"
              value={fromDate}
            />
          </div>
          <div>
            <label htmlFor="exception-to">To (optional)</label>
            <input
              id="exception-to"
              onChange={(event) => setToDate(event.target.value)}
              type="date"
              value={toDate}
            />
          </div>
        </div>

        <div className="admin-form__row">
          <div>
            <label htmlFor="exception-start">Start time (optional)</label>
            <input
              id="exception-start"
              onChange={(event) => setStartTime(event.target.value)}
              step={900}
              type="time"
              value={startTime}
            />
          </div>
          <div>
            <label htmlFor="exception-end">End time (optional)</label>
            <input
              id="exception-end"
              onChange={(event) => setEndTime(event.target.value)}
              step={900}
              type="time"
              value={endTime}
            />
          </div>
        </div>

        <div className="admin-form__actions">
          <button className="button button--primary" disabled={saving || !effectiveStaffId} type="submit">
            {saving ? 'Saving…' : 'Add exception'}
          </button>
        </div>
      </form>

      {state === 'loading' ? <LoadingState label="Loading exceptions…" compact /> : null}
      {state === 'error' ? (
        <ErrorState message={error} onRetry={() => void reload()} title="Exceptions unavailable" />
      ) : null}

      {state === 'ready' ? (
        <div className="surface-card admin-panel">
          <div className="admin-panel__header">
            <h2>Upcoming exceptions</h2>
            <span className="admin-panel__hint">{exceptions.length} entries</span>
          </div>

          {exceptions.length === 0 ? (
            <p className="admin-empty">No schedule exceptions in the next 90 days.</p>
          ) : (
            <ul className="admin-exception-list">
              {exceptions.map((entry) => (
                <li className="admin-exception-row" key={entry.id}>
                  <span className="admin-exception-row__date">{entry.date}</span>
                  <span className="admin-exception-row__staff">{entry.staffName}</span>
                  <span className="admin-exception-row__type">
                    {entry.type.replaceAll('-', ' ')}
                    {entry.isFullDay ? ' · all day' : ''}
                  </span>
                  {confirmingId === entry.id ? (
                    <span className="admin-exception-row__actions">
                      <button className="admin-toggle" onClick={() => void handleDelete(entry)} type="button">
                        Confirm delete
                      </button>
                      <button className="admin-toggle" onClick={() => setConfirmingId('')} type="button">
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      className="admin-toggle"
                      onClick={() => setConfirmingId(entry.id)}
                      type="button"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
