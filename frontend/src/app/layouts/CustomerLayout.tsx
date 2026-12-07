import { NavLink, Outlet } from 'react-router'
import { Brand } from '../../components/shared/Brand'
import { SignOutButton } from '../../components/shared/SignOutButton'

const customerLinks = [
  { to: '/appointments', label: 'My appointments', end: true },
  { to: '/profile', label: 'My profile' },
]

export function CustomerLayout() {
  return (
    <div className="portal-layout customer-layout">
      <header className="portal-header">
        <div className="page-container portal-header__inner">
          <Brand compact />
          <nav className="portal-nav" aria-label="Customer navigation">
            {customerLinks.map((item) => <NavLink key={item.to} to={item.to} end={item.end}>{item.label}</NavLink>)}
          </nav>
          <div className="portal-header__actions">
            <LinkToBooking />
            <NavLink className="back-to-site" to="/">Studio home</NavLink>
            <SignOutButton className="portal-signout" />
          </div>
        </div>
      </header>
      <main className="portal-main"><Outlet /></main>
      <footer className="portal-footer page-container"><span>Cedar Lane Studio</span><span>Your appointments, all in one place.</span></footer>
    </div>
  )
}

function LinkToBooking() {
  return <NavLink className="button button--small button--primary" to="/booking">Book a visit</NavLink>
}
