import { useState, type FormEvent } from 'react'
import { updateProfile } from 'firebase/auth'
import { PageHeading } from '../components/ui/PageHeading'
import { ErrorState, LoadingState } from '../components/ui/StatusPanel'
import { useProfile } from '../hooks/useProfile'
import { saveMyProfile, type MyProfile } from '../lib/accountApi'
import { errorMessage } from '../lib/catalogApi'
import { auth } from '../lib/firebase'

type ProfileFormProps = {
  profile: MyProfile
  onSaved: (profile: MyProfile) => void
}

function ProfileForm({ profile, onSaved }: ProfileFormProps) {
  const [name, setName] = useState(profile.name)
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setSaveError('')
    setSaved(false)

    try {
      const updated = await saveMyProfile({
        name,
        phone: phone.trim() || undefined,
      })

      // Keep the Auth display name in step so the navigation updates at once.
      if (auth.currentUser && updated.name) {
        await updateProfile(auth.currentUser, { displayName: updated.name }).catch(
          () => undefined,
        )
      }

      onSaved(updated)
      setSaved(true)
    } catch (cause) {
      setSaveError(errorMessage(cause, 'Your profile could not be saved.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="profile-form surface-card" onSubmit={handleSubmit}>
      {saveError ? (
        <p className="auth-message auth-message--error" role="alert">{saveError}</p>
      ) : null}
      {saved ? (
        <p className="auth-message auth-message--success" role="status">
          Your profile has been updated.
        </p>
      ) : null}

      <label htmlFor="profile-name">Full name</label>
      <input
        autoComplete="name"
        id="profile-name"
        maxLength={100}
        minLength={2}
        onChange={(event) => setName(event.target.value)}
        required
        type="text"
        value={name}
      />

      <label htmlFor="profile-phone">Phone number (optional)</label>
      <input
        autoComplete="tel"
        id="profile-phone"
        maxLength={20}
        onChange={(event) => setPhone(event.target.value)}
        placeholder="+1 555 010 1234"
        type="tel"
        value={phone}
      />
      <p className="profile-form__hint">
        Used by the studio if we need to reach you about an appointment.
      </p>

      <label htmlFor="profile-email">Email address</label>
      <input
        disabled
        id="profile-email"
        type="email"
        value={profile.email || 'No email on this account'}
      />
      <p className="profile-form__hint">
        This is your sign-in address. Contact the studio if it needs to change.
      </p>

      <label>Account type</label>
      <p className="profile-form__readonly">
        {profile.role === 'admin' ? 'Administrator' : 'Customer'}
      </p>

      <div className="profile-form__actions">
        <button className="button button--primary" disabled={saving} type="submit">
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </form>
  )
}

export function ProfilePage() {
  const { state, profile, error, reload, setProfile } = useProfile()

  return (
    <div className="page-content profile-page">
      <PageHeading
        eyebrow="YOUR ACCOUNT"
        title="My profile"
        description="Keep your contact details up to date so the studio can reach you about your visits."
      />

      {state === 'loading' ? <LoadingState label="Loading your profile…" compact /> : null}

      {state === 'error' ? (
        <ErrorState
          message={error}
          onRetry={() => void reload()}
          title="Profile unavailable"
        />
      ) : null}

      {state === 'ready' && profile ? (
        <ProfileForm key={profile.uid} onSaved={setProfile} profile={profile} />
      ) : null}
    </div>
  )
}
