import { useId } from 'react'
import { Link } from 'react-router-dom'

type LogoProps = {
  compact?: boolean
}

export function Logo({ compact = false }: LogoProps) {
  const id = useId().replace(/:/g, '')
  return (
    <Link to="/" className="logo" aria-label={compact ? 'Предел — на главную' : undefined}>
      <span className="logo__mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none">
          <defs>
            <linearGradient id={`lg-${id}`} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8f82ff" />
              <stop offset="0.55" stopColor="#6c5ce7" />
              <stop offset="1" stopColor="#39d0a7" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill={`url(#lg-${id})`} />
          <path d="M9 29V11" stroke="white" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
          <path d="M9 29H31" stroke="white" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
          <path
            d="M12.5 24.5C16 24.5 17.2 14 21.2 14C24.4 14 24.2 20.5 28.5 20.5"
            stroke="white"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="21.2" cy="14" r="2.3" fill="white" />
        </svg>
      </span>
      {!compact && (
        <span className="logo__text">
          <strong>Предел</strong>
          <small>ЕГЭ · 2027</small>
        </span>
      )}
    </Link>
  )
}
