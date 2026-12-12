import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MapPin } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import type { Business } from '@/lib/types'
import { EmptyState, PageLoader } from '@/components/ui'

export default function Favorites() {
  const { user } = useAuth()
  const [stores, setStores] = useState<(Business & { live: number })[] | null>(null)

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data } = await supabase
        .from('favorites')
        .select('business:businesses(*)')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })
      const list = ((data ?? []) as unknown as { business: Business }[]).map((r) => r.business).filter(Boolean)
      const ids = list.map((b) => b.id)
      const counts: Record<string, number> = {}
      if (ids.length) {
        const { data: live } = await supabase
          .from('listings')
          .select('business_id')
          .in('business_id', ids)
          .eq('is_active', true)
          .gt('quantity_available', 0)
          .gt('pickup_end', new Date().toISOString())
        for (const l of live ?? []) counts[l.business_id] = (counts[l.business_id] ?? 0) + 1
      }
      setStores(list.map((b) => ({ ...b, live: counts[b.id] ?? 0 })))
    })()
  }, [user])

  if (stores === null) return <PageLoader />

  return (
    <div className="container-page pt-10">
      <h1 className="text-4xl font-semibold">Favorite stores</h1>
      <p className="mt-2 text-muted">Keep an eye on the places you love.</p>
      <div className="mt-8">
        {stores.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-6 w-6" />}
            title="No favorites yet"
            body="Tap “Save store” on any deal to follow that bakery or restaurant."
            action={<Link to="/deals" className="btn btn-primary">Explore deals</Link>}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((s) => (
              <Link key={s.id} to={`/stores/${s.id}`} className="card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
                {s.logo_url ? (
                  <img src={s.logo_url} alt="" className="h-16 w-16 rounded-2xl object-cover" />
                ) : (
                  <div className="grid h-16 w-16 place-items-center rounded-2xl bg-saffron-400 font-display text-2xl font-semibold">{s.name.charAt(0)}</div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{s.name}</div>
                  <div className="flex items-center gap-1 text-sm text-muted"><MapPin className="h-3.5 w-3.5" />{s.city || s.type}</div>
                  <div className={`mt-1 text-xs font-semibold ${s.live ? 'text-forest-500' : 'text-muted'}`}>
                    {s.live ? `${s.live} deal${s.live > 1 ? 's' : ''} live now` : 'Nothing live right now'}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
