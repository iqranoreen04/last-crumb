import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { errorMessage, supabase } from '@/lib/supabase'

export function FavoriteButton({ businessId, className = '' }: { businessId: string; className?: string }) {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [fav, setFav] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!user || profile?.role !== 'customer') return
    supabase
      .from('favorites')
      .select('business_id')
      .eq('customer_id', user.id)
      .eq('business_id', businessId)
      .maybeSingle()
      .then(({ data }) => setFav(Boolean(data)))
  }, [user, profile, businessId])

  if (profile?.role === 'business') return null

  async function toggle() {
    if (!user) return navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`)
    setBusy(true)
    const next = !fav
    setFav(next)
    const { error } = next
      ? await supabase.from('favorites').insert({ customer_id: user.id, business_id: businessId })
      : await supabase.from('favorites').delete().eq('customer_id', user.id).eq('business_id', businessId)
    setBusy(false)
    if (error) {
      setFav(!next)
      return toast.error(errorMessage(error))
    }
    toast.success(next ? 'Saved to favorites' : 'Removed from favorites')
  }

  return (
    <button
      onClick={toggle}
      disabled={busy}
      className={`btn btn-outline ${className}`}
      aria-pressed={fav}
      aria-label={fav ? 'Remove store from favorites' : 'Save store to favorites'}
    >
      <Heart className={`h-4 w-4 transition ${fav ? 'fill-tomato-500 text-tomato-500' : ''}`} />
      {fav ? 'Saved' : 'Save store'}
    </button>
  )
}
