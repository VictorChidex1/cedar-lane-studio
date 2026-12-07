import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { Brand } from '../../components/shared/Brand'
import { SignOutButton } from '../../components/shared/SignOutButton'
import { useAuthUser } from '../../hooks/useAuthUser'

const publicLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]
const currentYear = new Date().getFullYear()

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, loading: authLoading } = useAuthUser()

  return (
    <div className="public-layout">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="public-header">
        <div className="public-header__inner page-container">
          <Brand />
          <button
            className={`menu-toggle${menuOpen ? ' is-open' : ''}`}
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="public-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span /><span /><span />
          </button>
          <nav id="public-navigation" className={`public-nav${menuOpen ? ' public-nav--open' : ''}`} aria-label="Main navigation">
            {publicLinks.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setMenuOpen(false)}>{item.label}</NavLink>
            ))}
            {authLoading ? null : user ? (
              <>
                <NavLink className="public-nav__account" to="/appointments" onClick={() => setMenuOpen(false)}>My appointments</NavLink>
                <SignOutButton className="public-nav__signout" onSignOut={() => setMenuOpen(false)} />
              </>
            ) : (
              <NavLink className="public-nav__account" to="/login" onClick={() => setMenuOpen(false)}>Sign in</NavLink>
            )}
            <Link className="button button--small button--primary public-nav__cta" to="/booking" onClick={() => setMenuOpen(false)}>Book an appointment <span aria-hidden="true">↗</span></Link>
          </nav>
        </div>
      </header>
      <main id="main-content"><Outlet /></main>
      <footer className="public-footer">
        <div className="page-container public-footer__inner">
          <div className="public-footer__studio">
            <Brand compact />
            <p>Thoughtful care, with a little room to breathe.</p>
            <span>Hair · Beauty · Wellbeing</span>
          </div>
          <nav className="public-footer__nav" aria-label="Explore Cedar Lane Studio">
            <h2>Explore</h2>
            <ul>
              <li><Link to="/">Home</Link></li>
              <li><Link to="/services">Services</Link></li>
              <li><Link to="/about">Our story</Link></li>
              <li><Link to="/#faq">Frequently asked questions</Link></li>
              <li><Link to="/contact">Contact us</Link></li>
            </ul>
          </nav>
          <nav className="public-footer__nav" aria-label="Your Cedar Lane account">
            <h2>Your visit</h2>
            <ul>
              <li><Link to="/booking">Book an appointment</Link></li>
              <li><Link to="/appointments">My appointments</Link></li>
              {authLoading ? null : user ? null : (
                <li><Link to="/login">Sign in</Link></li>
              )}
            </ul>
          </nav>
          <div className="public-footer__bottom">
            <span>© {currentYear} Cedar Lane Studio</span>
            <span>Care, at your own pace.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
