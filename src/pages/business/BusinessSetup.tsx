import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { LocateFixed } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { errorMessage, supabase } from '@/lib/supabase'
import type { BusinessType } from '@/lib/types'
import { BUSINESS_TYPES } from '@/lib/format'
import { getPosition } from '@/lib/geo'
import { ImageUpload } from '@/components/ImageUpload'
import { Spinner } from '@/components/ui'

export default function BusinessSetup() {
  const { user, business, refresh } = useAuth()
  const navigate = useNavigate()
  const isSetup = useLocation().pathname.endsWith('/setup')
  const [busy, setBusy] = useState(false)
  const [locating, setLocating] = useState(false)
  const [form, setForm] = useState({
    name: '',
    type: 'restaurant' as BusinessType,
    description: '',
    address: '',
    city: '',
    phone: '',
    lat: null as number | null,
    lng: null as number | null,
    logo_url: null as string | null,
    cover_url: null as string | null,
  })

  useEffect(() => {
    if (business) {
      if (isSetup) navigate('/business', { replace: true })
      setForm({
        name: business.name,
        type: business.type,
        description: business.description,
        address: business.address,
        city: business.city,
        phone: business.phone ?? '',
        lat: business.lat,
        lng: business.lng,
        logo_url: business.logo_url,
        cover_url: business.cover_url,
      })
    }
  }, [business, isSetup, navigate])

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))

  async function locate() {
    setLocating(true)
    try {
      const c = await getPosition()
      setForm((f) => ({ ...f, lat: c.lat, lng: c.lng }))
      toast.success('Location pinned — customers nearby will see you first.')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setLocating(false)
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    setBusy(true)
    const payload = { ...form, name: form.name.trim(), phone: form.phone.trim() || null }
    const { error } = business
      ? await supabase.from('businesses').update(payload).eq('id', business.id)
      : await supabase.from('businesses').insert({ ...payload, owner_id: user.id })
    setBusy(false)
    if (error) return toast.error(errorMessage(error))
    await refresh()
    toast.success(business ? 'Store updated' : 'Your store is live! Add your first listing.')
    navigate(business ? '/business' : '/business/listings/new')
  }

  return (
    <div className="container-page max-w-3xl pt-10">
      <p className="text-sm font-semibold uppercase tracking-widest text-forest-500">{business ? 'Store settings' : 'Step 1 of 2'}</p>
      <h1 className="mt-2 text-4xl font-semibold">{business ? 'Edit your store' : 'Tell us about your store'}</h1>
      <p className="mt-2 text-muted">This is what customers see on your storefront and every listing.</p>

      <form onSubmit={submit} className="mt-8 space-y-6">
        <div className="card p-7">
          <div className="grid gap-6 sm:grid-cols-[8rem_1fr]">
            <div>
              <span className="label">Logo</span>
              <ImageUpload value={form.logo_url} onChange={(v) => set('logo_url', v)} folder="logos" aspect="aspect-square" round />
            </div>
            <div>
              <span className="label">Cover photo</span>
              <ImageUpload value={form.cover_url} onChange={(v) => set('cover_url', v)} folder="covers" aspect="aspect-[3/1]" label="Add a cover photo" />
            </div>
          </div>
        </div>

        <div className="card space-y-5 p-7">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="name">Store name</label>
              <input id="name" required className="input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Maison Levain" />
            </div>
            <div>
              <span className="label">Type</span>
              <div className="grid grid-cols-2 gap-2">
                {BUSINESS_TYPES.map((t) => (
                  <button key={t.value} type="button" onClick={() => set('type', t.value)} className={`chip justify-center ${form.type === t.value ? 'chip-active' : ''}`}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="phone">Phone</label>
              <input id="phone" type="tel" className="input" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="desc">About</label>
              <textarea id="desc" rows={3} className="input" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Family bakery since 1998 — sourdough, viennoiserie and the best cardamom buns in town." />
            </div>
          </div>
        </div>

        <div className="card space-y-5 p-7">
          <h2 className="font-sans text-lg font-semibold">Pickup location</h2>
          <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
            <div>
              <label className="label" htmlFor="address">Street address</label>
              <input id="address" required className="input" value={form.address} onChange={(e) => set('address', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="city">City</label>
              <input id="city" required className="input" value={form.city} onChange={(e) => set('city', e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={locate} className="btn btn-outline" disabled={locating}>
              {locating ? <Spinner className="h-4 w-4" /> : <LocateFixed className="h-4 w-4" />}
              {form.lat != null ? 'Update map pin' : 'Pin my current location'}
            </button>
            <span className="text-xs text-muted">
              {form.lat != null ? `📍 ${form.lat.toFixed(4)}, ${form.lng?.toFixed(4)}` : 'Do this from your shop so “near me” search finds you.'}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          {business && <button type="button" onClick={() => navigate(-1)} className="btn btn-ghost">Cancel</button>}
          <button className="btn btn-primary px-8" disabled={busy}>
            {busy && <Spinner className="h-4 w-4" />} {business ? 'Save changes' : 'Create store'}
          </button>
        </div>
      </form>
    </div>
  )
}
