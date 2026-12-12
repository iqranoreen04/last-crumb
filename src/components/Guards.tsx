import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import type { Role } from '@/lib/types'
import { PageLoader } from './ui'

/** Requires sign-in, and optionally a role. Business users without a store are sent to set one up. */
export function RequireAuth({ role, children, allowNoStore = false }: { role?: Role; children: ReactNode; allowNoStore?: boolean }) {
  const { user, profile, business, loading } = useAuth()
  const location = useLocation()

  if (loading || (user && !profile)) return <PageLoader />
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  if (role && profile?.role !== role) {
    return <Navigate to={profile?.role === 'business' ? '/business' : '/deals'} replace />
  }
  if (role === 'business' && !business && !allowNoStore) return <Navigate to="/business/setup" replace />
  return <>{children}</>
}

/** Pages only for visitors (login/signup). */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth()
  if (loading) return <PageLoader />
  if (user && profile) return <Navigate to={profile.role === 'business' ? '/business' : '/deals'} replace />
  return <>{children}</>
}
