import { useState } from 'react'
import { PageHeading } from '../components/ui/PageHeading'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useAdminSchedules } from '../hooks/useAdmin'
import { saveAdminWorkingHours, type ScheduleDay } from '../lib/adminApi'
import { errorMessage } from '../lib/catalogApi'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function toClock(minutes: number) {
  const hour = Math.floor(minutes / 60)
  const minute = minutes % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function toMinutes(value: string) {
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}

type EditorProps = {
  staffId: string
  initial: Record<string, ScheduleDay>
  onSaved: (hours: Record<string, ScheduleDay>) => void
}

function ScheduleEditor({ staffId, initial, onSaved }: EditorProps) {
  const [hours, setHours] = useState<Record<string, ScheduleDay>>(() =>
    structuredClone(initial),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  function update(day: string, patch: Partial<ScheduleDay>) {
    setHours((current) => ({ ...current, [day]: { ...current[day], ...patch } }))
    setSaved(false)
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      const result = await saveAdminWorkingHours(staffId, hours)
      onSaved(result.workingHours)
      setSaved(true)
    } catch (cause) {
      setError(errorMessage(cause, 'Those hours could not be saved.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-schedule-editor">
      {error ? (
        <p className="auth-message auth-message--error" role="alert">{error}</p>
      ) : null}
      {saved ? (
        <p className="auth-message auth-message--success" role="status">Working hours saved.</p>
      ) : null}

      <div className="admin-week">
        {WEEKDAYS.map((label, index) => {
          const day = hours[String(index)] ?? { isWorking: false, startMinute: 0, endMinute: 0 }
          const hasBreak =
            day.breakStartMinute !== undefined && day.breakEndMinute !== undefined

          return (
            <div className="admin-week__row" key={label} data-closed={!day.isWorking}>
              <span className="admin-week__day">{label}</span>
              <label className="admin-check">
                <input
                  checked={day.isWorking}
                  onChange={(event) =>
                    update(String(index), {
                      isWorking: event.target.checked,
                      startMinute: day.startMinute || 540,
                      endMinute: day.endMinute || 1020,
                    })
                  }
                  type="checkbox"
                />
                Open
              </label>

              {day.isWorking ? (
                <>
                  <input
                    aria-label={`${label} start`}
                    onChange={(event) =>
                      update(String(index), { startMinute: toMinutes(event.target.value) })
                    }
                    step={900}
                    type="time"
                    value={toClock(day.startMinute)}
                  />
                  <span className="admin-week__dash">to</span>
                  <input
                    aria-label={`${label} end`}
                    onChange={(event) =>
                      update(String(index), { endMinute: toMinutes(event.target.value) })
                    }
                    step={900}
                    type="time"
                    value={toClock(day.endMinute)}
                  />
                  <label className="admin-check">
                    <input
                      checked={hasBreak}
                      onChange={(event) =>
                        update(
                          String(index),
                          event.target.checked
                            ? { breakStartMinute: 750, breakEndMinute: 810 }
                            : { breakStartMinute: undefined, breakEndMinute: undefined },
                        )
                      }
                      type="checkbox"
                    />
                    Break
                  </label>
                  {hasBreak ? (
                    <>
                      <input
                        aria-label={`${label} break start`}
                        onChange={(event) =>
                          update(String(index), {
                            breakStartMinute: toMinutes(event.target.value),
                          })
                        }
                        step={900}
                        type="time"
                        value={toClock(day.breakStartMinute ?? 750)}
                      />
                      <span className="admin-week__dash">to</span>
                      <input
                        aria-label={`${label} break end`}
                        onChange={(event) =>
                          update(String(index), { breakEndMinute: toMinutes(event.target.value) })
                        }
                        step={900}
                        type="time"
                        value={toClock(day.breakEndMinute ?? 810)}
                      />
                    </>
                  ) : null}
                </>
              ) : (
                <span className="admin-week__closed">Closed</span>
              )}
            </div>
          )
        })}
      </div>

      <div className="admin-form__actions">
        <button className="button button--primary" disabled={saving} onClick={() => void handleSave()} type="button">
          {saving ? 'Saving…' : 'Save working hours'}
        </button>
      </div>
    </div>
  )
}

export function AdminSchedulesPage() {
  const { state, schedules, error, reload, setSchedules } = useAdminSchedules()
  const [selectedId, setSelectedId] = useState('')

  const selected = schedules.find((entry) => entry.staffId === selectedId) ?? schedules[0]

  function handleSaved(hours: Record<string, ScheduleDay>) {
    if (!selected) return
    setSchedules((current) =>
      current.map((entry) =>
        entry.staffId === selected.staffId ? { ...entry, workingHours: hours } : entry,
      ),
    )
  }

  return (
    <div className="admin-schedules-page">
      <PageHeading
        eyebrow="AVAILABILITY"
        title="Working hours"
        description="Regular weekly hours per team member. Times are studio time and use 15-minute steps."
      />

      {state === 'loading' ? <LoadingState label="Loading working hours…" compact /> : null}
      {state === 'error' ? (
        <ErrorState message={error} onRetry={() => void reload()} title="Working hours unavailable" />
      ) : null}

      {state === 'ready' ? (
        <>
          <label className="admin-select-label" htmlFor="schedule-staff">Team member</label>
          <select
            className="admin-select"
            id="schedule-staff"
            onChange={(event) => setSelectedId(event.target.value)}
            value={selected?.staffId ?? ''}
          >
            {schedules.map((entry) => (
              <option key={entry.staffId} value={entry.staffId}>
                {entry.name}{entry.isActive ? '' : ' (inactive)'}
              </option>
            ))}
          </select>

          {selected ? (
            <div className="surface-card admin-panel">
              <ScheduleEditor
                initial={selected.workingHours}
                key={selected.staffId}
                onSaved={handleSaved}
                staffId={selected.staffId}
              />
            </div>
          ) : (
            <p className="admin-empty">No team members yet.</p>
          )}
        </>
      ) : null}
    </div>
  )
}
