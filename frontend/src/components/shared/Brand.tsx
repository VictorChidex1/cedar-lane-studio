import { Link } from 'react-router'

type BrandProps = { compact?: boolean; onNavigate?: () => void }

export function Brand({ compact = false, onNavigate }: BrandProps) {
  return (
    <Link className={`brand${compact ? ' brand--compact' : ''}`} to="/" aria-label="Cedar Lane Studio home" onClick={onNavigate}>
      <img src="/Cedar-lane-logo.png" alt="Cedar Lane Studio" />
    </Link>
  )
}
