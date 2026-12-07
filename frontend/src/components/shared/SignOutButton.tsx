import { signOut } from 'firebase/auth'
import { auth } from '../../lib/firebase'

type SignOutButtonProps = {
  className?: string
  onSignOut?: () => void
}

export function SignOutButton({ className, onSignOut }: SignOutButtonProps) {
  async function handleSignOut() {
    onSignOut?.()
    try {
      await signOut(auth)
    } catch {
      // onAuthStateChanged remains the source of truth: if this fails the
      // session is still valid and the UI keeps showing the real state.
    }
  }

  return (
    <button className={className} onClick={handleSignOut} type="button">Sign out</button>
  )
}
