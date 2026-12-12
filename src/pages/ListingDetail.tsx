import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Clock, Leaf, MapPin, Navigation, Phone, ShieldCheck, Store } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { errorMessage, supabase } from '@/lib/supabase'
import type { Listing, ListingWithBusiness, Order } from '@/lib/types'
import { categoryEmoji, categoryLabel, CO2_PER_MEAL_KG, discountPct, money, pickupWindow, timeStatus } from '@/lib/format'
import { mapsLink } from '@/lib/geo'
import { FavoriteButton } from '@/components/FavoriteButton'
import { EmptyState, FoodImage, PageLoader, QuantityStepper, Spinner } from '@/components/ui'

export default function ListingDetail() {
  const { id } = useParams()
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [listing, setListing] = useState<ListingWithBusiness | null | undefined>(undefined)
  const [qty, setQty] = useState(1)
  const [busy, setBusy] = useState(false)
  const [, tick] = useState(0)

  useEffect(() => {
    if (!id) return
    supabase
      .from('listings')
      .select('*, business:businesses(*)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => setListing((data as ListingWithBusiness) ?? null))

    // Live stock updates while the page is open
    const channel = supabase
      .channel(`listing-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'listings', filter: `id=eq.${id}` }, (p) =>
        setListing((prev) => (prev ? { ...prev, ...(p.new as Listing) } : prev)),
      )
      .subscribe()
    const t = setInterval(() => tick((n) => n + 1), 30000)
    return () => {
      supabase.removeChannel(channel)
      clearInterval(t)
    }
  }, [id])

  useEffect(() => {
    if (listing && qty > Math.max(1, listing.quantity_available)) setQty(Math.max(1, listing.quantity_available))
  }, [listing, qty])

  if (listing === undefined) return <PageLoader />
  if (listing === null)
    return (
      <div className="container-page pt-16">
        <EmptyState icon="🥡" title="This deal is gone" body="It may have been removed by the store." action={<Link to="/deals" className="btn btn-primary">Browse other deals</Link>} />
      </div>
    )

  const b = listing.business
  const pct = discountPct(listing.original_price, listing.discounted_price)
  const status = timeStatus(listing.pickup_start, listing.pickup_end)
  const ended = status.tone === 'ended'
  const soldOut = listing.quantity_available === 0
  const unavailable = ended || soldOut || !listing.is_active
  const isOwnStore = profile?.role === 'business'
  const saved = (listing.original_price - listing.discounted_price) * qty

  async function reserve() {
    if (!user) return navigate(`/login?next=${encodeURIComponent(`/deals/${id}`)}`)
    setBusy(true)
    const { data, error } = await supabase.rpc('reserve_listing', { p_listing_id: listing!.id, p_quantity: qty })
    setBusy(false)
    if (error) return toast.error(errorMessage(error))
    const order = data as Order
    toast.success('Reserved! Show your code at pickup.')
    navigate(`/orders/${order.id}`)
  }

  return (
    <div className="container-page pt-8">
      <button onClick={() => navigate(-1)} className="btn btn-ghost -ml-3 mb-4">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr]">
        {/* Left */}
        <div className="animate-rise">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-card">
            <FoodImage src={listing.image_url} alt={listing.title} emoji={categoryEmoji(listing.category)} className="text-8xl" />
            <div className="absolute left-4 top-4 rounded-full bg-tomato-500 px-3 py-1.5 text-sm font-bold text-white shadow">−{pct}%</div>
          </div>

          <div className="mt-8">
            <div className="flex flex-wrap gap-2">
              <span className="chip pointer-events-none">{categoryEmoji(listing.category)} {categoryLabel(listing.category)}</span>
              {listing.dietary.map((d) => (
                <span key={d} className="chip pointer-events-none border-forest-100 bg-forest-50 text-forest-700">{d}</span>
              ))}
            </div>
            <h1 className="mt-4 text-4xl font-semibold sm:text-5xl">{listing.title}</h1>
            {listing.description && <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-muted">{listing.description}</p>}
            {listing.category === 'surprise_bag' && (
              <p className="mt-4 rounded-2xl bg-saffron-100 px-4 py-3 text-sm">
                🎁 <strong>It’s a surprise!</strong> The exact contents depend on what’s left at the end of the day.
              </p>
            )}
          </div>

          {/* Store */}
          <div className="card mt-8 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Link to={`/stores/${b.id}`} className="flex items-center gap-4">
                {b.logo_url ? (
                  <img src={b.logo_url} alt="" className="h-14 w-14 rounded-2xl object-cover" />
                ) : (
                  <div className="grid h-14 w-14 place-items-center rounded-2xl bg-forest-800 font-display text-xl font-semibold text-cream-50">{b.name.charAt(0)}</div>
                )}
                <div>
                  <div className="text-lg font-semibold hover:underline">{b.name}</div>
                  <div className="text-sm capitalize text-muted">{b.type}{b.city ? ` · ${b.city}` : ''}</div>
                </div>
              </Link>
              <FavoriteButton businessId={b.id} />
            </div>
            <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {b.address && (
                <a href={mapsLink(b.address, b.lat, b.lng)} target="_blank" rel="noreferrer" className="flex items-start gap-2 text-muted hover:text-ink">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {b.address}
                </a>
              )}
              {b.phone && (
                <a href={`tel:${b.phone}`} className="flex items-center gap-2 text-muted hover:text-ink">
                  <Phone className="h-4 w-4" /> {b.phone}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Right: purchase panel */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-7 animate-rise [animation-delay:100ms]">
            <div className="flex items-end gap-3">
              <span className="font-display text-5xl font-semibold text-forest-800">{money(listing.discounted_price)}</span>
              <span className="pb-1.5 text-lg text-muted line-through">{money(listing.original_price)}</span>
            </div>
            <p className="mt-1 text-sm font-medium text-forest-500">You save {money(listing.original_price - listing.discounted_price)} each</p>

            <div className="mt-6 space-y-3 rounded-2xl bg-cream-100 p-4 text-sm">
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-forest-500" />
                <div>
                  <div className="font-medium">{pickupWindow(listing.pickup_start, listing.pickup_end)}</div>
                  <div className={`text-xs font-semibold ${status.tone === 'urgent' ? 'text-tomato-600' : 'text-muted'}`}>{status.label}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Store className="h-4 w-4 text-forest-500" />
                <span>
                  {soldOut ? (
                    <span className="font-semibold text-tomato-600">Sold out</span>
                  ) : (
                    <>
                      <span className="font-semibold">{listing.quantity_available}</span> of {listing.quantity_total} left
                    </>
                  )}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-cream-300">
                <div
                  className="h-full rounded-full bg-forest-500 transition-all"
                  style={{ width: `${(listing.quantity_available / listing.quantity_total) * 100}%` }}
                />
              </div>
            </div>

            {isOwnStore ? (
              <p className="mt-6 rounded-xl bg-cream-200 px-4 py-3 text-sm text-muted">You’re signed in as a store. Switch to a customer account to reserve.</p>
            ) : unavailable ? (
              <button className="btn btn-outline mt-6 w-full py-3" disabled>
                {!listing.is_active ? 'Paused by store' : soldOut ? 'Sold out' : 'Pickup ended'}
              </button>
            ) : (
              <>
                <div className="mt-6 flex items-center justify-between">
                  <span className="text-sm font-medium">Quantity</span>
                  <QuantityStepper value={qty} max={Math.min(10, listing.quantity_available)} onChange={setQty} />
                </div>
                <button onClick={reserve} disabled={busy} className="btn btn-primary mt-5 w-full py-3.5 text-base">
                  {busy && <Spinner className="h-4 w-4" />}
                  Reserve for {money(listing.discounted_price * qty)}
                </button>
                <p className="mt-3 text-center text-xs text-muted">You’ll pay at the store when you pick up.</p>
              </>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-cream-200 pt-5 text-xs text-muted">
              <div className="flex items-center gap-2">
                <Leaf className="h-4 w-4 text-forest-500" />
                ~{(CO2_PER_MEAL_KG * qty).toFixed(1)} kg CO₂e saved
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-forest-500" />
                Free cancellation
              </div>
              {!unavailable && !isOwnStore && (
                <div className="col-span-2 rounded-xl bg-forest-50 px-3 py-2 text-forest-700">
                  Total savings: <strong>{money(saved)}</strong>
                </div>
              )}
            </div>
          </div>
          {b.address && (
            <a href={mapsLink(b.address, b.lat, b.lng)} target="_blank" rel="noreferrer" className="btn btn-ghost mt-3 w-full">
              <Navigation className="h-4 w-4" /> Get directions
            </a>
          )}
        </aside>
      </div>
    </div>
  )
}
