import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { errorMessage, supabase } from '@/lib/supabase'
import type { Category, Listing } from '@/lib/types'
import { CATEGORIES, DIETARY, discountPct, money } from '@/lib/format'
import { ImageUpload } from '@/components/ImageUpload'
import { PageLoader, Spinner } from '@/components/ui'

/** Date → value for <input type="datetime-local"> in local time */
function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function defaultWindow() {
  const start = new Date()
  start.setMinutes(start.getMinutes() < 30 ? 30 : 60, 0, 0)
  const end = new Date(start)
  end.setHours(start.getHours() + 2)
  return { start: toLocalInput(start), end: toLocalInput(end) }
}

/** Keep the same time of day as an old listing, but move it to today. */
function sameTimeToday(iso: string) {
  const src = new Date(iso)
  const d = new Date()
  d.setHours(src.getHours(), src.getMinutes(), 0, 0)
  return toLocalInput(d)
}

export default function ListingForm() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const fromId = params.get('from')
  const { business } = useAuth()
  const navigate = useNavigate()
  const editing = Boolean(id)

  const [original, setOriginal] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(Boolean(id || fromId))
  const [busy, setBusy] = useState(false)
  const win = useMemo(defaultWindow, [])
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'surprise_bag' as Category,
    image_url: null as string | null,
    original_price: '',
    discounted_price: '',
    quantity_total: '5',
    pickup_start: win.start,
    pickup_end: win.end,
    dietary: [] as string[],
    is_active: true,
  })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))

  useEffect(() => {
    const sourceId = id || fromId
    if (!sourceId) return
    supabase
      .from('listings')
      .select('*')
      .eq('id', sourceId)
      .maybeSingle()
      .then(({ data }) => {
        const l = data as Listing | null
        if (l) {
          if (id) setOriginal(l)
          setForm({
            title: l.title,
            description: l.description,
            category: l.category,
            image_url: l.image_url,
            original_price: String(l.original_price),
            discounted_price: String(l.discounted_price),
            quantity_total: String(l.quantity_total),
            pickup_start: id ? toLocalInput(new Date(l.pickup_start)) : sameTimeToday(l.pickup_start),
            pickup_end: id ? toLocalInput(new Date(l.pickup_end)) : sameTimeToday(l.pickup_end),
            dietary: l.dietary,
            is_active: id ? l.is_active : true,
          })
        }
        setLoading(false)
      })
  }, [id, fromId])

  const op = Number(form.original_price)
  const dp = Number(form.discounted_price)
  const pct = op > 0 && dp > 0 && dp < op ? discountPct(op, dp) : null
  const reserved = original ? original.quantity_total - original.quantity_available : 0

  function applyDiscount(p: number) {
    if (!op) return toast.info('Enter the normal price first.')
    set('discounted_price', (Math.round(op * (1 - p / 100) * 100) / 100).toFixed(2))
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!business) return
    const qty = parseInt(form.quantity_total, 10)
    const start = new Date(form.pickup_start)
    const end = new Date(form.pickup_end)
    if (!(op > 0)) return toast.error('Enter the normal price.')
    if (!(dp >= 0) || dp >= op) return toast.error('The discounted price must be lower than the normal price.')
    if (!(qty > 0)) return toast.error('Quantity must be at least 1.')
    if (qty < reserved) return toast.error(`${reserved} already reserved — quantity can’t go below that.`)
    if (end <= start) return toast.error('Pickup must end after it starts.')
    if (!editing && end <= new Date()) return toast.error('The pickup window has already passed.')

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      image_url: form.image_url,
      original_price: op,
      discounted_price: dp,
      quantity_total: qty,
      quantity_available: original ? qty - reserved : qty,
      pickup_start: start.toISOString(),
      pickup_end: end.toISOString(),
      dietary: form.dietary,
      is_active: form.is_active,
    }
    setBusy(true)
    const { error } = editing
      ? await supabase.from('listings').update(payload).eq('id', id!)
      : await supabase.from('listings').insert({ ...payload, business_id: business.id })
    setBusy(false)
    if (error) return toast.error(errorMessage(error))
    toast.success(editing ? 'Listing updated' : 'Listing is live! 🎉')
    navigate('/business/listings')
  }

  if (loading) return <PageLoader />

  return (
    <div className="container-page max-w-5xl pt-8">
      <Link to="/business/listings" className="btn btn-ghost -ml-3 mb-4"><ArrowLeft className="h-4 w-4" /> Listings</Link>
      <h1 className="text-4xl font-semibold">{editing ? 'Edit listing' : fromId ? 'Re-list for today' : 'Post surplus food'}</h1>

      <form onSubmit={submit} className="mt-8 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <div className="card space-y-5 p-7">
            <div>
              <span className="label">What kind of food?</span>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button key={c.value} type="button" onClick={() => set('category', c.value)} className={`chip ${form.category === c.value ? 'chip-active' : ''}`}>
                    {c.emoji} {c.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="title">Title</label>
              <input id="title" required maxLength={80} className="input" value={form.title} onChange={(e) => set('title', e.target.value)}
                placeholder={form.category === 'surprise_bag' ? 'End-of-day pastry surprise bag' : 'Chicken biryani — family portion'} />
            </div>
            <div>
              <label className="label" htmlFor="desc">Description</label>
              <textarea id="desc" rows={4} maxLength={600} className="input" value={form.description} onChange={(e) => set('description', e.target.value)}
                placeholder="What might be included, portion size, how to reheat, allergens…" />
            </div>
            <div>
              <span className="label">Dietary info</span>
              <div className="flex flex-wrap gap-2">
                {DIETARY.map((d) => {
                  const on = form.dietary.includes(d)
                  return (
                    <button key={d} type="button" onClick={() => set('dietary', on ? form.dietary.filter((x) => x !== d) : [...form.dietary, d])}
                      className={`chip text-xs ${on ? 'chip-active' : ''}`}>
                      {d}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="card space-y-5 p-7">
            <h2 className="font-sans text-lg font-semibold">Price & quantity</h2>
            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="op">Normal price</label>
                <input id="op" type="number" step="0.01" min="0.01" required className="input" value={form.original_price} onChange={(e) => set('original_price', e.target.value)} placeholder="18.00" />
              </div>
              <div>
                <label className="label" htmlFor="dp">Your price</label>
                <input id="dp" type="number" step="0.01" min="0" required className="input" value={form.discounted_price} onChange={(e) => set('discounted_price', e.target.value)} placeholder="5.99" />
              </div>
              <div>
                <label className="label" htmlFor="qty">Quantity</label>
                <input id="qty" type="number" min={Math.max(1, reserved)} max={500} required className="input" value={form.quantity_total} onChange={(e) => set('quantity_total', e.target.value)} />
                {reserved > 0 && <p className="mt-1 text-xs text-muted">{reserved} already reserved</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted">Quick discount:</span>
              {[40, 50, 60, 70].map((p) => (
                <button key={p} type="button" onClick={() => applyDiscount(p)} className={`chip text-xs ${pct === p ? 'chip-active' : ''}`}>−{p}%</button>
              ))}
            </div>
          </div>

          <div className="card space-y-5 p-7">
            <h2 className="font-sans text-lg font-semibold">Pickup window</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="ps">From</label>
                <input id="ps" type="datetime-local" required className="input" value={form.pickup_start} onChange={(e) => set('pickup_start', e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="pe">Until</label>
                <input id="pe" type="datetime-local" required className="input" value={form.pickup_end} onChange={(e) => set('pickup_end', e.target.value)} />
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} className="h-4 w-4 accent-forest-700" />
              Visible to customers
            </label>
          </div>
        </div>

        {/* Preview + photo */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <span className="label">Photo</span>
            <ImageUpload value={form.image_url} onChange={(v) => set('image_url', v)} folder="listings" />
            <p className="mt-2 text-xs text-muted">Listings with a real photo get noticeably more reservations.</p>
          </div>
          <div className="card p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted">Customers see</div>
            <div className="mt-3 font-semibold">{form.title || 'Your listing title'}</div>
            <div className="mt-2 flex items-end gap-2">
              <span className="font-display text-3xl font-semibold text-forest-800">{dp ? money(dp) : '—'}</span>
              {op > 0 && <span className="pb-1 text-sm text-muted line-through">{money(op)}</span>}
              {pct != null && <span className="mb-1 rounded-full bg-tomato-500 px-2 py-0.5 text-xs font-bold text-white">−{pct}%</span>}
            </div>
            {pct != null && pct < 30 && <p className="mt-2 text-xs text-tomato-600">Tip: deals under 30% off move much slower.</p>}
          </div>
          <button className="btn btn-primary w-full py-3" disabled={busy}>
            {busy && <Spinner className="h-4 w-4" />} {editing ? 'Save changes' : 'Publish listing'}
          </button>
        </aside>
      </form>
    </div>
  )
}
