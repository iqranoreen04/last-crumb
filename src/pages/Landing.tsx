import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, Clock, Leaf, MapPin, Search, ShoppingBag, Sparkles, Store, TrendingUp, Wallet } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { ListingWithBusiness } from '@/lib/types'
import { CO2_PER_MEAL_KG, money } from '@/lib/format'
import { ListingCard, ListingCardSkeleton } from '@/components/ListingCard'

interface Stats { meals_saved: number; stores: number; money_saved: number }

export default function Landing() {
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const [stats, setStats] = useState<Stats | null>(null)
  const [deals, setDeals] = useState<ListingWithBusiness[] | null>(null)

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setDeals([])
      return
    }
    supabase.rpc('platform_stats').then(({ data }) => data && setStats(data as Stats))
    supabase
      .from('listings')
      .select('*, business:businesses(*)')
      .eq('is_active', true)
      .gt('quantity_available', 0)
      .gt('pickup_end', new Date().toISOString())
      .order('pickup_end', { ascending: true })
      .limit(4)
      .then(({ data }) => setDeals((data as ListingWithBusiness[]) ?? []))
  }, [])

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="grain pointer-events-none absolute inset-0" />
        <div className="absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-saffron-300/40 blur-3xl" />
        <div className="absolute -left-32 top-64 h-80 w-80 rounded-full bg-forest-100 blur-3xl" />

        <div className="container-page relative grid items-center gap-14 pb-20 pt-14 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-forest-100 bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-700">
              <Leaf className="h-3.5 w-3.5" /> Fighting food waste, one box at a time
            </span>
            <h1 className="mt-6 text-5xl font-semibold leading-[1.02] sm:text-6xl lg:text-7xl">
              Tonight’s leftovers,{' '}
              <span className="relative whitespace-nowrap italic text-forest-700">
                half the price
                <svg viewBox="0 0 300 12" className="absolute -bottom-2 left-0 w-full text-saffron-400" aria-hidden>
                  <path d="M2 9C60 3 140 2 298 7" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" />
                </svg>
              </span>
              .
            </h1>
            <p className="mt-7 max-w-xl text-lg text-muted">
              Local restaurants and bakeries list what they didn’t sell today. You reserve it at a steep discount, pick it
              up before closing, and good food gets eaten instead of thrown away.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                navigate(`/deals${q ? `?q=${encodeURIComponent(q)}` : ''}`)
              }}
              className="mt-8 flex max-w-xl items-center gap-2 rounded-full border border-cream-300 bg-cream-50 p-1.5 shadow-card focus-within:ring-4 focus-within:ring-forest-100"
            >
              <Search className="ml-3 h-5 w-5 shrink-0 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Croissants, biryani, sushi, a bakery near you…"
                className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted/70"
                aria-label="Search deals"
              />
              <button className="btn btn-primary shrink-0">Find food</button>
            </form>

            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-muted">
              <span className="flex items-center gap-2"><Wallet className="h-4 w-4 text-forest-500" /> Save 50–70%</span>
              <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-forest-500" /> Reserve in seconds</span>
              <span className="flex items-center gap-2"><ShoppingBag className="h-4 w-4 text-forest-500" /> Pay at pickup</span>
            </div>
          </div>

          <HeroVisual />
        </div>
      </section>

      {/* Impact */}
      <section className="container-page">
        <div className="grid gap-px overflow-hidden rounded-3xl border border-cream-300/70 bg-cream-300/70 sm:grid-cols-3">
          <Impact value={stats ? stats.meals_saved.toLocaleString() : '—'} label="meals rescued" />
          <Impact
            value={stats ? `${Math.round(stats.meals_saved * CO2_PER_MEAL_KG).toLocaleString()} kg` : '—'}
            label="CO₂e kept out of the air"
          />
          <Impact value={stats ? money(stats.money_saved) : '—'} label="saved by our community" />
        </div>
      </section>

      {/* How it works */}
      <section className="container-page mt-28">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-forest-500">How it works</p>
          <h2 className="mt-3 text-4xl font-semibold sm:text-5xl">Three taps between you and a bargain dinner.</h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            { icon: MapPin, n: '01', t: 'Discover nearby', d: 'See what cafés, bakeries and restaurants around you have left over today — sorted by distance or pickup time.' },
            { icon: Bell, n: '02', t: 'Reserve your box', d: 'Lock in your portion with one tap. You get a pickup code instantly; nothing is charged online.' },
            { icon: ShoppingBag, n: '03', t: 'Pick up & enjoy', d: 'Show your code at the counter during the pickup window, pay the discounted price, and enjoy.' },
          ].map((s, i) => (
            <div key={s.n} className="card relative p-7 animate-rise" style={{ animationDelay: `${i * 80}ms` }}>
              <span className="absolute right-6 top-5 font-display text-5xl font-semibold text-cream-300">{s.n}</span>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-forest-800 text-saffron-400">
                <s.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-6 text-2xl font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Latest deals */}
      <section className="container-page mt-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-forest-500">Going fast</p>
            <h2 className="mt-3 text-4xl font-semibold">Ending soon near you</h2>
          </div>
          <Link to="/deals" className="btn btn-outline">
            See all deals <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {deals === null
            ? Array.from({ length: 4 }).map((_, i) => <ListingCardSkeleton key={i} />)
            : deals.map((d) => <ListingCard key={d.id} listing={d} />)}
        </div>
        {deals?.length === 0 && (
          <div className="card mt-2 p-10 text-center text-sm text-muted">
            No live deals right now — stores usually post in the afternoon. Check back soon!
          </div>
        )}
      </section>

      {/* For business */}
      <section className="container-page mt-28">
        <div className="relative overflow-hidden rounded-[2rem] bg-forest-800 px-8 py-14 text-cream-50 sm:px-14">
          <div className="grain pointer-events-none absolute inset-0 opacity-60" />
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-forest-500/40 blur-3xl" />
          <div className="relative grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-saffron-400">For restaurants & bakeries</p>
              <h2 className="mt-3 text-4xl font-semibold sm:text-5xl">Turn end-of-day surplus into revenue.</h2>
              <p className="mt-5 max-w-lg text-cream-200">
                Post a listing in under a minute. Customers reserve, you hand it over and confirm with their code. No
                hardware, no commissions while we’re in early access.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/signup?role=business" className="btn btn-accent">
                  <Store className="h-4 w-4" /> List your store
                </Link>
                <Link to="/login" className="btn border border-white/20 text-cream-50 hover:bg-white/10">
                  Store sign in
                </Link>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: TrendingUp, t: 'Recover costs', d: 'Earn from food you’d otherwise bin.' },
                { icon: Sparkles, t: 'New regulars', d: 'Rescuers often come back at full price.' },
                { icon: Bell, t: 'Live orders', d: 'New reservations pop up instantly.' },
                { icon: Leaf, t: 'Track impact', d: 'See meals and CO₂ you’ve saved.' },
              ].map((f) => (
                <div key={f.t} className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                  <f.icon className="h-5 w-5 text-saffron-400" />
                  <div className="mt-3 font-semibold">{f.t}</div>
                  <div className="mt-1 text-sm text-cream-300">{f.d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function Impact({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-cream-50 px-8 py-8">
      <div className="font-display text-4xl font-semibold text-forest-800 tabular-nums">{value}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  )
}

function HeroVisual() {
  return (
    <div className="relative mx-auto h-[26rem] w-full max-w-md animate-rise [animation-delay:150ms]">
      <div className="absolute left-4 top-6 w-64 rotate-[-6deg] card p-4 shadow-lift">
        <div className="grid aspect-[4/3] place-items-center rounded-xl bg-gradient-to-br from-saffron-100 to-saffron-300 text-6xl">🥐</div>
        <div className="mt-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">Pastry surprise bag</div>
            <div className="text-xs text-muted">Maison Levain · 0.4 km</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted line-through">$18.00</div>
            <div className="font-display text-lg font-semibold text-forest-800">$5.99</div>
          </div>
        </div>
      </div>
      <div className="absolute right-0 top-28 w-64 rotate-[5deg] card p-4 shadow-lift">
        <div className="grid aspect-[4/3] place-items-center rounded-xl bg-gradient-to-br from-forest-100 to-forest-300 text-6xl">🍛</div>
        <div className="mt-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">Chicken karahi box</div>
            <div className="text-xs text-muted">Spice Route · 1.2 km</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted line-through">$14.50</div>
            <div className="font-display text-lg font-semibold text-forest-800">$6.00</div>
          </div>
        </div>
      </div>
      <div className="absolute bottom-2 left-10 flex items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-cream-50 shadow-lift">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-saffron-400 text-ink">✓</span>
        <div>
          <div className="text-xs text-cream-300">Pickup code</div>
          <div className="font-mono text-lg font-bold tracking-[0.3em]">7F3A2C</div>
        </div>
      </div>
      <div className="absolute right-6 top-0 rounded-full bg-tomato-500 px-3 py-1.5 text-sm font-bold text-white shadow-lift">−67%</div>
    </div>
  )
}
