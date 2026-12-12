import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, DollarSign, Leaf, Package, Plus, Receipt, UtensilsCrossed } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import type { Listing } from '@/lib/types'
import { CO2_PER_MEAL_KG, isSameDay, money, pickupWindow, timeStatus } from '@/lib/format'
import { PageLoader, StatCard, StatusBadge } from '@/components/ui'
import { useBusinessOrders } from './useBusinessOrders'
import { PickupVerifier } from './PickupVerifier'

export default function Dashboard() {
  const { business, profile } = useAuth()
  const { orders, setOrders } = useBusinessOrders(business?.id)
  const [listings, setListings] = useState<Listing[] | null>(null)

  useEffect(() => {
    if (!business) return
    supabase
      .from('listings')
      .select('*')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setListings((data as Listing[]) ?? []))
  }, [business])

  const stats = useMemo(() => {
    const list = orders ?? []
    const now = new Date()
    const done = list.filter((o) => o.status === 'picked_up')
    const todayDone = done.filter((o) => o.picked_up_at && isSameDay(new Date(o.picked_up_at), now))
    // Last 7 days of rescued items for the sparkline
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now)
      d.setDate(now.getDate() - (6 - i))
      return {
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        value: done.filter((o) => o.picked_up_at && isSameDay(new Date(o.picked_up_at), d)).reduce((s, o) => s + o.quantity, 0),
      }
    })
    return {
      open: list.filter((o) => o.status === 'reserved'),
      todayRevenue: todayDone.reduce((s, o) => s + Number(o.total_price), 0),
      totalRevenue: done.reduce((s, o) => s + Number(o.total_price), 0),
      meals: done.reduce((s, o) => s + o.quantity, 0),
      days,
    }
  }, [orders])

  if (!orders || !listings) return <PageLoader />

  const live = listings.filter((l) => l.is_active && new Date(l.pickup_end) > new Date())
  const maxDay = Math.max(1, ...stats.days.map((d) => d.value))
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="container-page pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{greeting}, {profile?.full_name.split(' ')[0] || 'there'}</p>
          <h1 className="text-4xl font-semibold">{business?.name}</h1>
        </div>
        <Link to="/business/listings/new" className="btn btn-primary">
          <Plus className="h-4 w-4" /> New listing
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard tone="forest" label="Today’s revenue" value={money(stats.todayRevenue)} hint={`${money(stats.totalRevenue)} all time`} icon={<DollarSign className="h-5 w-5" />} />
        <StatCard label="Awaiting pickup" value={stats.open.length} hint="open reservations" icon={<Receipt className="h-5 w-5" />} />
        <StatCard label="Live listings" value={live.length} hint={`${live.reduce((s, l) => s + l.quantity_available, 0)} items left`} icon={<Package className="h-5 w-5" />} />
        <StatCard tone="saffron" label="Meals rescued" value={stats.meals} hint={`≈ ${(stats.meals * CO2_PER_MEAL_KG).toFixed(0)} kg CO₂e avoided`} icon={<Leaf className="h-5 w-5" />} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {/* Open reservations */}
          <section className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-lg font-semibold">Awaiting pickup</h2>
              <Link to="/business/orders" className="flex items-center gap-1 text-sm font-medium text-forest-700 hover:underline">
                All orders <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            {stats.open.length === 0 ? (
              <p className="mt-6 rounded-xl bg-cream-100 px-4 py-8 text-center text-sm text-muted">No open reservations. New ones appear here instantly.</p>
            ) : (
              <ul className="mt-4 divide-y divide-cream-200">
                {stats.open.slice(0, 6).map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{o.quantity}× {o.listing.title}</div>
                      <div className="text-xs text-muted">{o.customer?.full_name || 'Customer'} · {money(o.total_price)}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold tracking-widest">{o.pickup_code}</span>
                      <StatusBadge status={o.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Live listings */}
          <section className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-lg font-semibold">Live now</h2>
              <Link to="/business/listings" className="flex items-center gap-1 text-sm font-medium text-forest-700 hover:underline">
                Manage <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            {live.length === 0 ? (
              <div className="mt-6 flex flex-col items-center rounded-xl bg-cream-100 px-4 py-8 text-center">
                <UtensilsCrossed className="h-6 w-6 text-muted" />
                <p className="mt-2 text-sm text-muted">Nothing on sale. Got surplus today?</p>
                <Link to="/business/listings/new" className="btn btn-primary mt-4">Post surplus</Link>
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {live.map((l) => {
                  const sold = l.quantity_total - l.quantity_available
                  return (
                    <li key={l.id}>
                      <Link to={`/business/listings/${l.id}/edit`} className="block rounded-xl border border-cream-200 p-4 transition hover:border-ink/30">
                        <div className="flex items-center justify-between gap-3">
                          <span className="truncate font-medium">{l.title}</span>
                          <span className="shrink-0 text-sm font-semibold">{money(l.discounted_price)}</span>
                        </div>
                        <div className="mt-1 flex justify-between text-xs text-muted">
                          <span>{pickupWindow(l.pickup_start, l.pickup_end)}</span>
                          <span>{timeStatus(l.pickup_start, l.pickup_end).label}</span>
                        </div>
                        <div className="mt-3 flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream-200">
                            <div className="h-full rounded-full bg-forest-500" style={{ width: `${(sold / l.quantity_total) * 100}%` }} />
                          </div>
                          <span className="text-xs font-medium tabular-nums">{sold}/{l.quantity_total} reserved</span>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <PickupVerifier onDone={(o) => setOrders((prev) => (prev ?? []).map((x) => (x.id === o.id ? { ...x, ...o } : x)))} />

          <section className="card p-6">
            <h2 className="font-sans text-lg font-semibold">Last 7 days</h2>
            <p className="text-xs text-muted">Items picked up</p>
            <div className="mt-6 flex h-36 items-end gap-2">
              {stats.days.map((d, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-semibold tabular-nums text-muted">{d.value || ''}</span>
                  <div
                    className={`w-full rounded-t-lg ${i === 6 ? 'bg-saffron-400' : 'bg-forest-300'}`}
                    style={{ height: `${Math.max(3, (d.value / maxDay) * 70)}%` }}
                    title={`${d.label}: ${d.value}`}
                  />
                  <span className="text-[10px] text-muted">{d.label}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
