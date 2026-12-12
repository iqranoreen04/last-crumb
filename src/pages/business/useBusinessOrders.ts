import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import type { BusinessOrder } from '@/lib/types'

const SELECT = '*, listing:listings(id, title, image_url, pickup_start, pickup_end), customer:profiles(id, full_name, phone)'

/** Loads a store's orders and keeps them live via Supabase Realtime. */
export function useBusinessOrders(businessId: string | undefined) {
  const [orders, setOrders] = useState<BusinessOrder[] | null>(null)

  const load = useCallback(async () => {
    if (!businessId) return
    const { data } = await supabase
      .from('orders')
      .select(SELECT)
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .limit(500)
    setOrders((data as BusinessOrder[]) ?? [])
  }, [businessId])

  useEffect(() => {
    if (!businessId) return
    load()
    const channel = supabase
      .channel(`biz-orders-${businessId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `business_id=eq.${businessId}` },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            const { data } = await supabase.from('orders').select(SELECT).eq('id', (payload.new as { id: string }).id).maybeSingle()
            if (data) {
              const o = data as BusinessOrder
              setOrders((prev) => [o, ...(prev ?? []).filter((x) => x.id !== o.id)])
              toast.success(`New reservation: ${o.quantity}× ${o.listing.title}`, { description: `Code ${o.pickup_code}` })
            }
          } else if (payload.eventType === 'UPDATE') {
            const n = payload.new as BusinessOrder
            setOrders((prev) => (prev ?? []).map((x) => (x.id === n.id ? { ...x, ...n, listing: x.listing, customer: x.customer } : x)))
          }
        },
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [businessId, load])

  return { orders, setOrders, reload: load }
}
