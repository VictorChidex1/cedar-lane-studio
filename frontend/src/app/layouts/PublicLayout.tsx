import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { Brand } from '../../components/shared/Brand'

const publicLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About' },
]
const currentYear = new Date().getFullYear()

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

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
            <NavLink className="public-nav__account" to="/login" onClick={() => setMenuOpen(false)}>Sign in</NavLink>
            <Link className="button button--small button--primary public-nav__cta" to="/booking" onClick={() => setMenuOpen(false)}>Book an appointment <span aria-hidden="true">↗</span></Link>
          </nav>
        </div>
      </header>
      <main id="main-content"><Outlet /></main>
      <footer className="public-footer">
        <div className="page-container public-footer__inner">
          <Brand compact />
          <p>Thoughtful care, with a little room to breathe.</p>
          <span>© {currentYear} Cedar Lane Studio</span>
        </div>
      </footer>
    </div>
  )
}
