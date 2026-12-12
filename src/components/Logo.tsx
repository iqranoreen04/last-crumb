import { Link } from 'react-router-dom'

export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#1f3d2b" />
      <path
        d="M9 19c0-5 3.5-9 8.5-9 2.2 0 4 .6 5.5 1.6-1 .2-1.8.9-1.8 2 0 1.2 1 2.1 2.2 2.1.5 0 .9-.1 1.3-.4.2.7.3 1.4.3 2.2 0 4.6-3.8 7.5-8 7.5S9 23.6 9 19z"
        fill="#f2b33d"
      />
      <circle cx="14" cy="18" r="1.3" fill="#1f3d2b" />
      <circle cx="18" cy="21" r="1.1" fill="#1f3d2b" />
    </svg>
  )
}

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight">
      <LogoMark />
      <span>
        Last<span className="text-forest-500">Crumb</span>
      </span>
    </Link>
  )
}
