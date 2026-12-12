import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock, MapPin, Navigation, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage, supabase } from '@/lib/supabase'
import type { Order, OrderWithDetails } from '@/lib/types'
import { dateTime, money, pickupWindow, timeStatus } from '@/lib/format'
import { mapsLink } from '@/lib/geo'
import { EmptyState, PageLoader, Spinner, StatusBadge } from '@/components/ui'

export default function OrderDetail() {
  const { id } = useParams()
  const [order, setOrder] = useState<OrderWithDetails | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!id) return
    supabase
      .from('orders')
      .select('*, listing:listings(*), business:businesses(*)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => setOrder((data as OrderWithDetails) ?? null))

    // When the store confirms pickup, flip the screen live
    const channel = supabase
      .channel(`order-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` }, (p) =>
        setOrder((prev) => (prev ? { ...prev, ...(p.new as Order) } : prev)),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [id])

  if (order === undefined) return <PageLoader />
  if (order === null)
    return (
      <div className="container-page pt-16">
        <EmptyState icon="🧾" title="Order not found" action={<Link to="/orders" className="btn btn-primary">My orders</Link>} />
      </div>
    )

  const status = timeStatus(order.listing.pickup_start, order.listing.pickup_end)
  const missed = order.status === 'reserved' && status.tone === 'ended'

  async function cancel() {
    if (!confirm('Cancel this reservation? The item goes back on sale for others.')) return
    setBusy(true)
    const { data, error } = await supabase.rpc('cancel_order', { p_order_id: order!.id })
    setBusy(false)
    if (error) return toast.error(errorMessage(error))
    setOrder({ ...order!, ...(data as Order) })
    toast.success('Reservation cancelled')
  }

  return (
    <div className="container-page max-w-2xl pt-8">
      <Link to="/orders" className="btn btn-ghost -ml-3 mb-4">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>

      <div className="card overflow-hidden animate-rise">
        {/* Ticket header */}
        <div className={`relative px-7 py-8 text-center ${order.status === 'reserved' && !missed ? 'bg-forest-800 text-cream-50' : 'bg-cream-200'}`}>
          <div className="grain pointer-events-none absolute inset-0 opacity-50" />
          <div className="relative">
            {order.status === 'picked_up' ? (
              <>
                <CheckCircle2 className="mx-auto h-12 w-12 text-forest-500" />
                <h1 className="mt-3 text-3xl font-semibold">Enjoy your meal!</h1>
                <p className="mt-1 text-sm text-muted">Picked up {order.picked_up_at ? dateTime(order.picked_up_at) : ''}. Thanks for rescuing food 💚</p>
              </>
            ) : order.status === 'cancelled' ? (
              <>
                <XCircle className="mx-auto h-12 w-12 text-muted" />
                <h1 className="mt-3 text-3xl font-semibold">Reservation cancelled</h1>
              </>
            ) : missed ? (
              <>
                <Clock className="mx-auto h-12 w-12 text-muted" />
                <h1 className="mt-3 text-3xl font-semibold">Pickup window ended</h1>
                <p className="mt-1 text-sm text-muted">Contact the store if you’re on your way.</p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-cream-300">Show this code at the counter</p>
                <div className="mt-3 font-mono text-5xl font-bold tracking-[0.35em] text-saffron-400 sm:text-6xl">{order.pickup_code}</div>
                <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm">
                  <Clock className="h-4 w-4" /> {pickupWindow(order.listing.pickup_start, order.listing.pickup_end)}
                </p>
                <p className={`mt-2 text-xs font-semibold ${status.tone === 'urgent' ? 'text-saffron-300' : 'text-cream-300'}`}>{status.label}</p>
              </>
            )}
          </div>
        </div>

        {/* Perforation */}
        <div className="relative h-0 border-t-2 border-dashed border-cream-300">
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-cream-100" />
          <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-cream-100" />
        </div>

        <div className="space-y-5 p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Link to={`/deals/${order.listing.id}`} className="text-lg font-semibold hover:underline">{order.listing.title}</Link>
              <div className="text-sm text-muted">
                <Link to={`/stores/${order.business.id}`} className="hover:underline">{order.business.name}</Link>
              </div>
            </div>
            <StatusBadge status={order.status} />
          </div>

          <dl className="grid grid-cols-2 gap-4 rounded-2xl bg-cream-100 p-4 text-sm">
            <div><dt className="text-muted">Quantity</dt><dd className="font-semibold">{order.quantity}</dd></div>
            <div><dt className="text-muted">Pay at pickup</dt><dd className="font-semibold">{money(order.total_price)}</dd></div>
            <div><dt className="text-muted">You saved</dt><dd className="font-semibold text-forest-700">{money((order.original_unit_price - order.unit_price) * order.quantity)}</dd></div>
            <div><dt className="text-muted">Reserved</dt><dd className="font-semibold">{dateTime(order.created_at)}</dd></div>
          </dl>

          {order.business.address && (
            <a href={mapsLink(order.business.address, order.business.lat, order.business.lng)} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl border border-cream-300 p-4 text-sm hover:border-ink/30">
              <span className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-500" />{order.business.address}{order.business.city ? `, ${order.business.city}` : ''}</span>
              <Navigation className="h-4 w-4 shrink-0 text-forest-500" />
            </a>
          )}

          {order.status === 'reserved' && !missed && (
            <button onClick={cancel} disabled={busy} className="btn btn-danger w-full">
              {busy && <Spinner className="h-4 w-4" />} Cancel reservation
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
