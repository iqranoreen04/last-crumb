import type { BusinessType, Category } from './types'

const currency = new Intl.NumberFormat(undefined, { style: 'currency', currency: import.meta.env.VITE_CURRENCY || 'USD' })
export const money = (n: number) => currency.format(Number(n) || 0)

export const discountPct = (original: number, discounted: number) =>
  original > 0 ? Math.round((1 - discounted / original) * 100) : 0

const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
const day = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

export function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

export function dayLabel(d: Date) {
  const now = new Date()
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  if (isSameDay(d, now)) return 'Today'
  if (isSameDay(d, tomorrow)) return 'Tomorrow'
  return day.format(d)
}

export function pickupWindow(start: string, end: string) {
  const s = new Date(start)
  const e = new Date(end)
  return `${dayLabel(s)} · ${time.format(s)} – ${time.format(e)}`
}

export function dateTime(iso: string) {
  const d = new Date(iso)
  return `${dayLabel(d)}, ${time.format(d)}`
}

/** "Ends in 2h 15m" / "Pickup starts in 40m" / "Ended" */
export function timeStatus(start: string, end: string, now = Date.now()) {
  const s = new Date(start).getTime()
  const e = new Date(end).getTime()
  if (now >= e) return { label: 'Pickup ended', tone: 'ended' as const }
  if (now < s) return { label: `Pickup in ${duration(s - now)}`, tone: 'upcoming' as const }
  const left = e - now
  return { label: `Ends in ${duration(left)}`, tone: left < 60 * 60 * 1000 ? ('urgent' as const) : ('open' as const) }
}

function duration(ms: number) {
  const mins = Math.max(1, Math.round(ms / 60000))
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h < 24) return m ? `${h}h ${m}m` : `${h}h`
  const d = Math.floor(h / 24)
  return `${d}d ${h % 24}h`
}

export const CATEGORIES: { value: Category; label: string; emoji: string }[] = [
  { value: 'surprise_bag', label: 'Surprise bag', emoji: '🛍️' },
  { value: 'meal', label: 'Meals', emoji: '🍛' },
  { value: 'bakery', label: 'Bakery', emoji: '🥐' },
  { value: 'dessert', label: 'Desserts', emoji: '🍰' },
  { value: 'grocery', label: 'Groceries', emoji: '🥬' },
  { value: 'drinks', label: 'Drinks', emoji: '☕' },
]
export const categoryLabel = (c: Category) => CATEGORIES.find((x) => x.value === c)?.label ?? c
export const categoryEmoji = (c: Category) => CATEGORIES.find((x) => x.value === c)?.emoji ?? '🍽️'

export const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'bakery', label: 'Bakery' },
  { value: 'cafe', label: 'Café' },
  { value: 'grocery', label: 'Grocery' },
]

export const DIETARY = ['Vegetarian', 'Vegan', 'Halal', 'Gluten-free', 'Dairy-free', 'Contains nuts']

/** Rough average used by food-waste orgs: ~2.5 kg CO₂e avoided per rescued meal. */
export const CO2_PER_MEAL_KG = 2.5
