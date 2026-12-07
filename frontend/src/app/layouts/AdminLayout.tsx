import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { Brand } from '../../components/shared/Brand'
import { SignOutButton } from '../../components/shared/SignOutButton'
import { useAuthUser } from '../../hooks/useAuthUser'
import { prefetchAdminData } from '../../lib/adminPrefetch'

const adminLinks = [
  { to: '/admin', label: 'Overview', icon: '◫', end: true },
  { to: '/admin/appointments', label: 'Appointments', icon: '▤' },
  { to: '/admin/notifications', label: 'Notifications', icon: '✉' },
  { to: '/admin/services', label: 'Services', icon: '✳' },
  { to: '/admin/staff', label: 'Staff', icon: '♧' },
  { to: '/admin/schedules', label: 'Schedules', icon: '◷' },
  { to: '/admin/schedule-exceptions', label: 'Schedule exceptions', icon: '⌑' },
]

export function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user } = useAuthUser()
  const identity = user?.displayName?.trim() || user?.email || 'Studio admin'
  const initial = (identity.trim()[0] ?? 'C').toUpperCase()

  useEffect(() => {
    prefetchAdminData()
  }, [])

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar${menuOpen ? ' admin-sidebar--open' : ''}`}>
        <div className="admin-sidebar__brand"><Brand compact /><span className="admin-label">Studio operations</span></div>
        <p className="sidebar-caption">WORKSPACE</p>
        <nav className="admin-nav" aria-label="Administrator navigation">
          {adminLinks.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setMenuOpen(false)}>
              <span className="admin-nav__icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar__bottom">
          <div className="admin-account"><span className="admin-account__avatar">{initial}</span><span><strong>{identity}</strong><small>Administrator</small></span></div>
          <SignOutButton className="admin-signout" />
          <Link className="sidebar-home" to="/">← Return to studio site</Link>
        </div>
      </aside>
      <div className="admin-main-column">
        <header className="admin-topbar">
          <button className="admin-menu-toggle" type="button" aria-expanded={menuOpen} aria-label={menuOpen ? 'Close admin navigation' : 'Open admin navigation'} onClick={() => setMenuOpen((open) => !open)}>
            <span /><span /><span />
          </button>
          <div><p className="admin-topbar__eyebrow">CEDAR LANE STUDIO</p><p className="admin-topbar__title">Studio workspace</p></div>
          <span className="admin-status"><i /> Secure area</span>
        </header>
        <main className="admin-content"><Outlet /></main>
      </div>
      {menuOpen ? <button aria-label="Close navigation" className="sidebar-scrim" onClick={() => setMenuOpen(false)} /> : null}
    </div>
  )
}
