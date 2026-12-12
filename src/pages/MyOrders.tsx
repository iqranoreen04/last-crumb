import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Leaf, PiggyBank, Receipt, UtensilsCrossed } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import type { OrderWithDetails } from '@/lib/types'
import { categoryEmoji, CO2_PER_MEAL_KG, dateTime, money, pickupWindow } from '@/lib/format'
import { EmptyState, FoodImage, PageLoader, StatCard, StatusBadge } from '@/components/ui'

export default function MyOrders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<OrderWithDetails[] | null>(null)
  const [tab, setTab] = useState<'active' | 'past'>('active')

  useEffect(() => {
    if (!user) return
    supabase
      .from('orders')
      .select('*, listing:listings(*), business:businesses(*)')
      .eq('customer_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setOrders((data as OrderWithDetails[]) ?? []))
  }, [user])

  const { active, past, meals, saved } = useMemo(() => {
    const list = orders ?? []
    const isActive = (o: OrderWithDetails) => o.status === 'reserved' && new Date(o.listing.pickup_end) > new Date()
    const done = list.filter((o) => o.status === 'picked_up')
    return {
      active: list.filter(isActive),
      past: list.filter((o) => !isActive(o)),
      meals: done.reduce((s, o) => s + o.quantity, 0),
      saved: done.reduce((s, o) => s + (o.original_unit_price - o.unit_price) * o.quantity, 0),
    }
  }, [orders])

  if (orders === null) return <PageLoader />
  const shown = tab === 'active' ? active : past

  return (
    <div className="container-page pt-10">
      <h1 className="text-4xl font-semibold">My orders</h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <StatCard tone="forest" label="Meals rescued" value={meals} icon={<UtensilsCrossed className="h-5 w-5" />} />
        <StatCard label="Money saved" value={money(saved)} icon={<PiggyBank className="h-5 w-5" />} />
        <StatCard tone="saffron" label="CO₂e avoided" value={`${(meals * CO2_PER_MEAL_KG).toFixed(1)} kg`} icon={<Leaf className="h-5 w-5" />} />
      </div>

      <div className="mt-10 inline-flex rounded-full border border-cream-300 bg-cream-50 p-1">
        {(['active', 'past'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition ${tab === t ? 'bg-forest-800 text-cream-50' : 'text-muted hover:text-ink'}`}
          >
            {t === 'active' ? `Upcoming (${active.length})` : `History (${past.length})`}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {shown.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6" />}
            title={tab === 'active' ? 'No upcoming pickups' : 'No past orders yet'}
            body="Every box you rescue shows up here, along with your pickup code."
            action={<Link to="/deals" className="btn btn-primary">Find a deal</Link>}
          />
        ) : (
          shown.map((o) => (
            <Link key={o.id} to={`/orders/${o.id}`} className="card flex items-center gap-4 p-4 transition hover:shadow-lift">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                <FoodImage src={o.listing.image_url} alt={o.listing.title} emoji={categoryEmoji(o.listing.category)} className="text-3xl" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-semibold">{o.listing.title}</span>
                  <StatusBadge status={o.status} />
                </div>
                <div className="mt-0.5 text-sm text-muted">{o.business.name} · {o.quantity}× · {money(o.total_price)}</div>
                <div className="mt-1 text-xs text-muted">
                  {o.status === 'reserved' ? `Pickup ${pickupWindow(o.listing.pickup_start, o.listing.pickup_end)}` : `Ordered ${dateTime(o.created_at)}`}
                </div>
              </div>
              {o.status === 'reserved' && (
                <div className="hidden text-right sm:block">
                  <div className="text-xs text-muted">Code</div>
                  <div className="font-mono text-lg font-bold tracking-widest">{o.pickup_code}</div>
                </div>
              )}
              <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
