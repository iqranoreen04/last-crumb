import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { LocateFixed, Search, SlidersHorizontal, UtensilsCrossed } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage, isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Category, ListingWithBusiness } from '@/lib/types'
import { CATEGORIES, DIETARY, discountPct } from '@/lib/format'
import { distanceKm, formatKm, getPosition, type Coords } from '@/lib/geo'
import { ListingCard, ListingCardSkeleton } from '@/components/ListingCard'
import { EmptyState, Spinner } from '@/components/ui'

type Sort = 'ending' | 'discount' | 'price' | 'distance'

export default function Browse() {
  const [params, setParams] = useSearchParams()
  const [listings, setListings] = useState<ListingWithBusiness[] | null>(null)
  const [coords, setCoords] = useState<Coords | null>(null)
  const [locating, setLocating] = useState(false)
  const [showFilters, setShowFilters] = useState(false)

  const q = params.get('q') ?? ''
  const category = (params.get('category') as Category | null) ?? null
  const sort = (params.get('sort') as Sort | null) ?? 'ending'
  const diet = params.get('diet')
  const hideSoldOut = params.get('soldout') !== 'show'

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setListings([])
      return
    }
    supabase
      .from('listings')
      .select('*, business:businesses(*)')
      .eq('is_active', true)
      .gt('pickup_end', new Date().toISOString())
      .order('pickup_end', { ascending: true })
      .limit(300)
      .then(({ data, error }) => {
        if (error) toast.error(errorMessage(error))
        setListings((data as ListingWithBusiness[]) ?? [])
      })
  }, [])

  async function locate() {
    setLocating(true)
    try {
      setCoords(await getPosition())
      setParam('sort', 'distance')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setLocating(false)
    }
  }

  const results = useMemo(() => {
    if (!listings) return null
    const needle = q.trim().toLowerCase()
    const withDistance = listings.map((l) => ({
      l,
      km:
        coords && l.business.lat != null && l.business.lng != null
          ? distanceKm(coords, { lat: l.business.lat, lng: l.business.lng })
          : null,
    }))
    const filtered = withDistance.filter(({ l }) => {
      if (hideSoldOut && l.quantity_available === 0) return false
      if (category && l.category !== category) return false
      if (diet && !l.dietary.includes(diet)) return false
      if (needle) {
        const hay = `${l.title} ${l.description} ${l.business.name} ${l.business.city} ${l.business.type}`.toLowerCase()
        if (!hay.includes(needle)) return false
      }
      return true
    })
    const sorters: Record<Sort, (a: (typeof filtered)[0], b: (typeof filtered)[0]) => number> = {
      ending: (a, b) => +new Date(a.l.pickup_end) - +new Date(b.l.pickup_end),
      discount: (a, b) =>
        discountPct(b.l.original_price, b.l.discounted_price) - discountPct(a.l.original_price, a.l.discounted_price),
      price: (a, b) => a.l.discounted_price - b.l.discounted_price,
      distance: (a, b) => (a.km ?? Infinity) - (b.km ?? Infinity),
    }
    return filtered.sort(sorters[sort])
  }, [listings, q, category, diet, sort, coords, hideSoldOut])

  const activeFilterCount = [diet, !hideSoldOut].filter(Boolean).length

  return (
    <div className="container-page pt-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-semibold sm:text-5xl">Rescue something delicious</h1>
        <p className="text-muted">Surplus from local kitchens, available today only.</p>
      </div>

      {/* Toolbar */}
      <div className="sticky top-16 z-30 -mx-4 mt-8 border-b border-cream-300/60 bg-cream-100/90 px-4 py-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setParam('q', e.target.value || null)}
              placeholder="Search dishes, stores or cities"
              className="input rounded-full pl-11"
              aria-label="Search"
            />
          </div>
          <div className="flex gap-2">
            <button onClick={locate} className={`btn ${coords ? 'btn-primary' : 'btn-outline'}`} disabled={locating}>
              {locating ? <Spinner className="h-4 w-4" /> : <LocateFixed className="h-4 w-4" />}
              {coords ? 'Near me' : 'Use my location'}
            </button>
            <select
              value={sort}
              onChange={(e) => setParam('sort', e.target.value === 'ending' ? null : e.target.value)}
              className="input w-auto rounded-full pr-8"
              aria-label="Sort by"
            >
              <option value="ending">Ending soonest</option>
              <option value="discount">Biggest discount</option>
              <option value="price">Lowest price</option>
              <option value="distance" disabled={!coords}>Nearest{!coords ? ' (needs location)' : ''}</option>
            </select>
            <button onClick={() => setShowFilters((s) => !s)} className="btn btn-outline relative" aria-expanded={showFilters}>
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">Filters</span>
              {activeFilterCount > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-tomato-500 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          <button className={`chip shrink-0 ${!category ? 'chip-active' : ''}`} onClick={() => setParam('category', null)}>
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              className={`chip shrink-0 ${category === c.value ? 'chip-active' : ''}`}
              onClick={() => setParam('category', category === c.value ? null : c.value)}
            >
              <span>{c.emoji}</span> {c.label}
            </button>
          ))}
        </div>

        {showFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-2 animate-rise">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted">Dietary</span>
            {DIETARY.filter((d) => d !== 'Contains nuts').map((d) => (
              <button key={d} className={`chip text-xs ${diet === d ? 'chip-active' : ''}`} onClick={() => setParam('diet', diet === d ? null : d)}>
                {d}
              </button>
            ))}
            <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!hideSoldOut}
                onChange={(e) => setParam('soldout', e.target.checked ? 'show' : null)}
                className="h-4 w-4 accent-forest-700"
              />
              Show sold out
            </label>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="mt-8">
        {results && (
          <p className="mb-4 text-sm text-muted">
            {results.length} {results.length === 1 ? 'deal' : 'deals'} available
          </p>
        )}
        {results === null ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <ListingCardSkeleton key={i} />)}
          </div>
        ) : results.length === 0 ? (
          <EmptyState
            icon={<UtensilsCrossed className="h-6 w-6" />}
            title="Nothing matches — yet"
            body="Stores usually post their surplus in the afternoon. Try clearing filters or check back a little later."
            action={
              (q || category || diet) && (
                <button className="btn btn-outline" onClick={() => setParams({}, { replace: true })}>
                  Clear all filters
                </button>
              )
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.map(({ l, km }, i) => (
              <div key={l.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
                <ListingCard listing={l} distance={km != null ? formatKm(km) : undefined} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
