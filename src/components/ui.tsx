import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import type { OrderStatus } from '@/lib/types'

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} aria-label="Loading" />
}

export function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-forest-700">
      <Spinner className="h-7 w-7" />
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode
  title: string
  body?: string
  action?: ReactNode
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-saffron-100 text-2xl text-saffron-500">
        {icon}
      </div>
      <h3 className="text-xl font-semibold">{title}</h3>
      {body && <p className="mt-2 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

const STATUS_STYLES: Record<OrderStatus, string> = {
  reserved: 'bg-saffron-100 text-saffron-500',
  picked_up: 'bg-forest-50 text-forest-700',
  cancelled: 'bg-cream-200 text-muted',
}
const STATUS_LABEL: Record<OrderStatus, string> = {
  reserved: 'Ready for pickup',
  picked_up: 'Picked up',
  cancelled: 'Cancelled',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  )
}

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
}: {
  value: number
  min?: number
  max: number
  onChange: (n: number) => void
}) {
  return (
    <div className="inline-flex items-center rounded-full border border-cream-300 bg-cream-50">
      <button
        type="button"
        className="grid h-10 w-10 place-items-center rounded-full text-lg hover:bg-cream-200 disabled:opacity-40"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Decrease quantity"
      >
        −
      </button>
      <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="grid h-10 w-10 place-items-center rounded-full text-lg hover:bg-cream-200 disabled:opacity-40"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'cream',
}: {
  label: string
  value: ReactNode
  hint?: string
  icon: ReactNode
  tone?: 'cream' | 'forest' | 'saffron'
}) {
  const tones = {
    cream: 'bg-cream-50 border-cream-300/70',
    forest: 'bg-forest-800 text-cream-50 border-forest-800',
    saffron: 'bg-saffron-100 border-saffron-300/60',
  }
  return (
    <div className={`rounded-2xl border p-5 shadow-card ${tones[tone]}`}>
      <div className="flex items-center justify-between">
        <span className={`text-sm font-medium ${tone === 'forest' ? 'text-cream-200' : 'text-muted'}`}>{label}</span>
        <span className={tone === 'forest' ? 'text-saffron-400' : 'text-forest-500'}>{icon}</span>
      </div>
      <div className="mt-3 font-display text-3xl font-semibold tabular-nums">{value}</div>
      {hint && <div className={`mt-1 text-xs ${tone === 'forest' ? 'text-cream-300' : 'text-muted'}`}>{hint}</div>}
    </div>
  )
}

export function FoodImage({ src, alt, emoji, className = '' }: { src: string | null; alt: string; emoji: string; className?: string }) {
  if (src) return <img src={src} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className}`} />
  return (
    <div
      className={`grid h-full w-full place-items-center bg-gradient-to-br from-saffron-100 via-cream-200 to-forest-100 text-5xl ${className}`}
      role="img"
      aria-label={alt}
    >
      {emoji}
    </div>
  )
}
