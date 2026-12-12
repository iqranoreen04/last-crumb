import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Copy, Eye, EyeOff, Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { errorMessage, supabase } from '@/lib/supabase'
import type { Listing } from '@/lib/types'
import { categoryEmoji, discountPct, money, pickupWindow, timeStatus } from '@/lib/format'
import { EmptyState, FoodImage, PageLoader } from '@/components/ui'

type Filter = 'live' | 'ended' | 'all'

export default function Listings() {
  const { business } = useAuth()
  const navigate = useNavigate()
  const [listings, setListings] = useState<Listing[] | null>(null)
  const [filter, setFilter] = useState<Filter>('live')

  useEffect(() => {
    if (!business) return
    supabase
      .from('listings')
      .select('*')
      .eq('business_id', business.id)
      .order('pickup_end', { ascending: false })
      .then(({ data }) => setListings((data as Listing[]) ?? []))
  }, [business])

  if (!listings) return <PageLoader />

  const now = new Date()
  const isLive = (l: Listing) => new Date(l.pickup_end) > now
  const shown = listings.filter((l) => (filter === 'all' ? true : filter === 'live' ? isLive(l) : !isLive(l)))

  async function toggle(l: Listing) {
    const { error } = await supabase.from('listings').update({ is_active: !l.is_active }).eq('id', l.id)
    if (error) return toast.error(errorMessage(error))
    setListings((prev) => prev!.map((x) => (x.id === l.id ? { ...x, is_active: !l.is_active } : x)))
    toast.success(l.is_active ? 'Listing paused' : 'Listing is live again')
  }

  async function remove(l: Listing) {
    if (!confirm(`Delete “${l.title}”? Orders already placed for it will also be removed.`)) return
    const { error } = await supabase.from('listings').delete().eq('id', l.id)
    if (error) return toast.error(errorMessage(error))
    setListings((prev) => prev!.filter((x) => x.id !== l.id))
    toast.success('Listing deleted')
  }

  return (
    <div className="container-page pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold">Listings</h1>
          <p className="mt-1 text-muted">Post today’s surplus, re-list yesterday’s favourites in one tap.</p>
        </div>
        <Link to="/business/listings/new" className="btn btn-primary"><Plus className="h-4 w-4" /> New listing</Link>
      </div>

      <div className="mt-8 inline-flex rounded-full border border-cream-300 bg-cream-50 p-1">
        {(['live', 'ended', 'all'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-5 py-2 text-sm font-semibold capitalize transition ${filter === f ? 'bg-forest-800 text-cream-50' : 'text-muted hover:text-ink'}`}>
            {f === 'live' ? `Current (${listings.filter(isLive).length})` : f === 'ended' ? 'Ended' : 'All'}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {shown.length === 0 ? (
          <EmptyState
            icon={<Package className="h-6 w-6" />}
            title={filter === 'live' ? 'Nothing on sale right now' : 'No listings here'}
            body="Got food that won’t sell before closing? List it in under a minute."
            action={<Link to="/business/listings/new" className="btn btn-primary">Create a listing</Link>}
          />
        ) : (
          shown.map((l) => {
            const st = timeStatus(l.pickup_start, l.pickup_end)
            const sold = l.quantity_total - l.quantity_available
            return (
              <div key={l.id} className={`card flex flex-col gap-4 p-4 sm:flex-row sm:items-center ${!l.is_active ? 'opacity-70' : ''}`}>
                <div className="h-20 w-full shrink-0 overflow-hidden rounded-xl sm:w-28">
                  <FoodImage src={l.image_url} alt={l.title} emoji={categoryEmoji(l.category)} className="text-3xl" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold">{l.title}</span>
                    {!l.is_active && <span className="rounded-full bg-cream-200 px-2 py-0.5 text-xs font-semibold text-muted">Paused</span>}
                    {l.quantity_available === 0 && <span className="rounded-full bg-forest-50 px-2 py-0.5 text-xs font-semibold text-forest-700">Sold out 🎉</span>}
                  </div>
                  <div className="mt-1 text-sm text-muted">
                    {money(l.discounted_price)} <span className="line-through">{money(l.original_price)}</span> · −{discountPct(l.original_price, l.discounted_price)}% · {sold}/{l.quantity_total} reserved
                  </div>
                  <div className="mt-1 text-xs text-muted">{pickupWindow(l.pickup_start, l.pickup_end)} · {st.label}</div>
                </div>
                <div className="flex shrink-0 gap-1">
                  {isLive(l) && (
                    <button onClick={() => toggle(l)} className="btn btn-ghost px-3" title={l.is_active ? 'Pause' : 'Resume'} aria-label={l.is_active ? 'Pause listing' : 'Resume listing'}>
                      {l.is_active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  )}
                  <button onClick={() => navigate(`/business/listings/new?from=${l.id}`)} className="btn btn-ghost px-3" title="Duplicate for today" aria-label="Duplicate listing">
                    <Copy className="h-4 w-4" />
                  </button>
                  <Link to={`/business/listings/${l.id}/edit`} className="btn btn-ghost px-3" title="Edit" aria-label="Edit listing">
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button onClick={() => remove(l)} className="btn btn-ghost px-3 text-tomato-600" title="Delete" aria-label="Delete listing">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
