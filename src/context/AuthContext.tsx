import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Business, Profile } from '@/lib/types'

interface AuthState {
  session: Session | null
  user: User | null
  profile: Profile | null
  business: Business | null
  loading: boolean
  refresh: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [business, setBusiness] = useState<Business | null>(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null)
      setBusiness(null)
      return
    }
    const { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
    let prof = p as Profile | null
    // The DB trigger normally creates the profile; this covers a race right after sign-up.
    if (!prof) {
      prof = {
        id: user.id,
        full_name: (user.user_metadata?.full_name as string) ?? '',
        role: user.user_metadata?.role === 'business' ? 'business' : 'customer',
        phone: null,
        created_at: new Date().toISOString(),
      }
    }
    setProfile(prof)
    if (prof.role === 'business') {
      const { data: b } = await supabase.from('businesses').select('*').eq('owner_id', user.id).maybeSingle()
      setBusiness((b as Business | null) ?? null)
    } else {
      setBusiness(null)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      await loadProfile(data.session?.user ?? null)
      if (active) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        // Defer so we don't call Supabase inside its own auth callback.
        setTimeout(() => loadProfile(s?.user ?? null), 0)
      }
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [loadProfile])

  const refresh = useCallback(async () => {
    await loadProfile(session?.user ?? null)
  }, [loadProfile, session])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setProfile(null)
    setBusiness(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ session, user: session?.user ?? null, profile, business, loading, refresh, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
