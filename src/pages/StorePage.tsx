import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MapPin, Navigation, Phone } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Business, Listing, ListingWithBusiness } from '@/lib/types'
import { mapsLink } from '@/lib/geo'
import { ListingCard } from '@/components/ListingCard'
import { FavoriteButton } from '@/components/FavoriteButton'
import { EmptyState, PageLoader } from '@/components/ui'

export default function StorePage() {
  const { id } = useParams()
  const [store, setStore] = useState<Business | null | undefined>(undefined)
  const [listings, setListings] = useState<ListingWithBusiness[]>([])

  useEffect(() => {
    if (!id) return
    Promise.all([
      supabase.from('businesses').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('listings')
        .select('*')
        .eq('business_id', id)
        .eq('is_active', true)
        .gt('pickup_end', new Date().toISOString())
        .order('pickup_end'),
    ]).then(([b, l]) => {
      const biz = (b.data as Business) ?? null
      setStore(biz)
      if (biz) setListings(((l.data as Listing[]) ?? []).map((x) => ({ ...x, business: biz })))
    })
  }, [id])

  if (store === undefined) return <PageLoader />
  if (store === null)
    return (
      <div className="container-page pt-16">
        <EmptyState icon="🏪" title="Store not found" action={<Link to="/deals" className="btn btn-primary">Browse deals</Link>} />
      </div>
    )

  return (
    <div>
      <div className="relative h-56 overflow-hidden bg-forest-800 sm:h-72">
        {store.cover_url ? (
          <img src={store.cover_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="grain h-full w-full bg-gradient-to-br from-forest-800 via-forest-700 to-forest-500" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
      </div>
      <div className="container-page">
        <div className="relative -mt-16 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-5">
            {store.logo_url ? (
              <img src={store.logo_url} alt="" className="h-32 w-32 rounded-3xl border-4 border-cream-100 object-cover shadow-lift" />
            ) : (
              <div className="grid h-32 w-32 place-items-center rounded-3xl border-4 border-cream-100 bg-saffron-400 font-display text-5xl font-semibold shadow-lift">
                {store.name.charAt(0)}
              </div>
            )}
            <div className="pb-2">
              <span className="text-sm font-semibold capitalize text-forest-500">{store.type}</span>
              <h1 className="text-4xl font-semibold">{store.name}</h1>
            </div>
          </div>
          <div className="flex gap-2 pb-2">
            <FavoriteButton businessId={store.id} />
            {store.address && (
              <a href={mapsLink(store.address, store.lat, store.lng)} target="_blank" rel="noreferrer" className="btn btn-primary">
                <Navigation className="h-4 w-4" /> Directions
              </a>
            )}
          </div>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_2.5fr]">
          <aside className="space-y-4 text-sm">
            {store.description && <p className="leading-relaxed text-muted">{store.description}</p>}
            {store.address && (
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-500" /> {store.address}{store.city ? `, ${store.city}` : ''}</p>
            )}
            {store.phone && (
              <a href={`tel:${store.phone}`} className="flex items-center gap-2 hover:underline"><Phone className="h-4 w-4 text-forest-500" /> {store.phone}</a>
            )}
          </aside>
          <section>
            <h2 className="mb-5 text-2xl font-semibold">Available today</h2>
            {listings.length === 0 ? (
              <EmptyState icon="⏳" title="Nothing listed right now" body="Save this store to your favorites and check back later today." />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((l) => <ListingCard key={l.id} listing={l} />)}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
