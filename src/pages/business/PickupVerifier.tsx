import { useState, type FormEvent } from 'react'
import { ScanLine } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage, supabase } from '@/lib/supabase'
import type { Order } from '@/lib/types'
import { money } from '@/lib/format'
import { Spinner } from '@/components/ui'

export function PickupVerifier({ onDone }: { onDone: (o: Order) => void }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (code.trim().length < 6) return toast.error('Pickup codes are 6 characters.')
    setBusy(true)
    const { data, error } = await supabase.rpc('complete_order', { p_code: code.trim() })
    setBusy(false)
    if (error) return toast.error(errorMessage(error))
    const o = data as Order
    toast.success(`Code ${o.pickup_code} confirmed`, { description: `${o.quantity} item(s) · collect ${money(o.total_price)}` })
    setCode('')
    onDone(o)
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-forest-800 p-5 text-cream-50 shadow-card">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <ScanLine className="h-4 w-4 text-saffron-400" /> Confirm a pickup
      </div>
      <p className="mt-1 text-xs text-cream-300">Type the 6-character code the customer shows you.</p>
      <div className="mt-4 flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 6))}
          placeholder="7F3A2C"
          className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 font-mono text-lg font-bold tracking-[0.3em] text-cream-50 placeholder:text-cream-50/30 focus:border-saffron-400 focus:outline-none"
          aria-label="Pickup code"
          inputMode="text"
          autoCapitalize="characters"
        />
        <button className="btn btn-accent" disabled={busy}>
          {busy && <Spinner className="h-4 w-4" />} Confirm
        </button>
      </div>
    </form>
  )
}
