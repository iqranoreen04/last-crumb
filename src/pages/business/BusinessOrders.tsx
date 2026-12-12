import { useMemo, useState } from 'react'
import { Check, Phone, Receipt, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { errorMessage, supabase } from '@/lib/supabase'
import type { Order, OrderStatus } from '@/lib/types'
import { dateTime, money, pickupWindow } from '@/lib/format'
import { EmptyState, PageLoader, StatusBadge } from '@/components/ui'
import { useBusinessOrders } from './useBusinessOrders'
import { PickupVerifier } from './PickupVerifier'

export default function BusinessOrders() {
  const { business } = useAuth()
  const { orders, setOrders } = useBusinessOrders(business?.id)
  const [tab, setTab] = useState<OrderStatus>('reserved')
  const [query, setQuery] = useState('')

  const counts = useMemo(() => {
    const c = { reserved: 0, picked_up: 0, cancelled: 0 }
    for (const o of orders ?? []) c[o.status]++
    return c
  }, [orders])

  if (!orders) return <PageLoader />

  const patch = (o: Order) => setOrders((prev) => (prev ?? []).map((x) => (x.id === o.id ? { ...x, ...o } : x)))
  const needle = query.trim().toLowerCase()
  const shown = orders.filter(
    (o) =>
      o.status === tab &&
      (!needle ||
        o.pickup_code.toLowerCase().includes(needle) ||
        o.listing.title.toLowerCase().includes(needle) ||
        (o.customer?.full_name ?? '').toLowerCase().includes(needle)),
  )

  async function complete(id: string) {
    const { data, error } = await supabase.rpc('complete_order', { p_order_id: id })
    if (error) return toast.error(errorMessage(error))
    patch(data as Order)
    toast.success('Marked as picked up')
  }

  async function cancel(id: string) {
    if (!confirm('Cancel this reservation? The quantity goes back on sale.')) return
    const { data, error } = await supabase.rpc('cancel_order', { p_order_id: id })
    if (error) return toast.error(errorMessage(error))
    patch(data as Order)
    toast.success('Reservation cancelled')
  }

  return (
    <div className="container-page pt-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-4xl font-semibold">Orders</h1>
          <p className="mt-1 flex items-center gap-2 text-muted">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-forest-500 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-forest-500" /></span>
            Live — new reservations appear automatically
          </p>
        </div>
        <div className="w-full lg:w-96"><PickupVerifier onDone={patch} /></div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-full border border-cream-300 bg-cream-50 p-1">
          {([['reserved', 'To collect'], ['picked_up', 'Picked up'], ['cancelled', 'Cancelled']] as const).map(([v, label]) => (
            <button key={v} onClick={() => setTab(v)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === v ? 'bg-forest-800 text-cream-50' : 'text-muted hover:text-ink'}`}>
              {label} <span className="opacity-60">({counts[v]})</span>
            </button>
          ))}
        </div>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search code, item or name" className="input rounded-full sm:w-72" aria-label="Search orders" />
      </div>

      <div className="mt-6">
        {shown.length === 0 ? (
          <EmptyState icon={<Receipt className="h-6 w-6" />} title="No orders here" body={tab === 'reserved' ? 'When customers reserve, they’ll pop up here in real time.' : undefined} />
        ) : (
          <div className="card overflow-hidden">
            <div className="hidden grid-cols-[7rem_1fr_1fr_6rem_9rem_auto] gap-4 border-b border-cream-200 bg-cream-100 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted md:grid">
              <span>Code</span><span>Item</span><span>Customer</span><span>Total</span><span>Status</span><span className="w-24" />
            </div>
            <ul className="divide-y divide-cream-200">
              {shown.map((o) => (
                <li key={o.id} className="grid gap-2 px-5 py-4 md:grid-cols-[7rem_1fr_1fr_6rem_9rem_auto] md:items-center md:gap-4">
                  <span className="font-mono text-lg font-bold tracking-widest">{o.pickup_code}</span>
                  <div className="min-w-0">
                    <div className="truncate font-medium">{o.quantity}× {o.listing.title}</div>
                    <div className="text-xs text-muted">{o.status === 'reserved' ? pickupWindow(o.listing.pickup_start, o.listing.pickup_end) : dateTime(o.picked_up_at || o.cancelled_at || o.created_at)}</div>
                  </div>
                  <div className="min-w-0 text-sm">
                    <div className="truncate">{o.customer?.full_name || 'Customer'}</div>
                    {o.customer?.phone && <a href={`tel:${o.customer.phone}`} className="flex items-center gap-1 text-xs text-muted hover:text-ink"><Phone className="h-3 w-3" />{o.customer.phone}</a>}
                  </div>
                  <span className="font-semibold tabular-nums">{money(o.total_price)}</span>
                  <span><StatusBadge status={o.status} /></span>
                  <div className="flex w-24 justify-end gap-1">
                    {o.status === 'reserved' && (
                      <>
                        <button onClick={() => complete(o.id)} className="grid h-9 w-9 place-items-center rounded-full bg-forest-800 text-cream-50 hover:bg-forest-700" title="Mark picked up" aria-label="Mark picked up"><Check className="h-4 w-4" /></button>
                        <button onClick={() => cancel(o.id)} className="grid h-9 w-9 place-items-center rounded-full bg-cream-200 text-muted hover:bg-tomato-100 hover:text-tomato-600" title="Cancel" aria-label="Cancel reservation"><X className="h-4 w-4" /></button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
