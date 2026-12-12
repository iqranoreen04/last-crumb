import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Heart, LayoutDashboard, LogOut, Menu, Package, Receipt, Search, Store, User, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { isSupabaseConfigured } from '@/lib/supabase'
import { Logo } from './Logo'
import { PageLoader } from './ui'

function navClass({ isActive }: { isActive: boolean }) {
  return `flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition ${
    isActive ? 'bg-forest-800 text-cream-50' : 'text-ink hover:bg-cream-200'
  }`
}

export function Layout() {
  const { user, profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    setOpen(false)
    setMenu(false)
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  const isBusiness = profile?.role === 'business'
  const links = isBusiness
    ? [
        { to: '/business', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/business/listings', label: 'Listings', icon: Package },
        { to: '/business/orders', label: 'Orders', icon: Receipt },
      ]
    : [
        { to: '/deals', label: 'Find deals', icon: Search },
        ...(user
          ? [
              { to: '/orders', label: 'My orders', icon: Receipt },
              { to: '/favorites', label: 'Favorites', icon: Heart },
            ]
          : []),
      ]

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col">
      {!isSupabaseConfigured && (
        <div className="bg-tomato-500 px-4 py-2 text-center text-sm font-medium text-white">
          Supabase isn’t connected yet — copy <code className="rounded bg-white/20 px-1">.env.example</code> to{' '}
          <code className="rounded bg-white/20 px-1">.env.local</code>, add your keys and restart the dev server.
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-cream-300/60 bg-cream-100/85 backdrop-blur-md">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Logo to={isBusiness ? '/business' : '/'} />

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
                <l.icon className="h-4 w-4" />
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setMenu((m) => !m)}
                  className="flex items-center gap-2 rounded-full border border-cream-300 bg-cream-50 py-1 pl-1 pr-3 text-sm font-medium hover:border-ink/30"
                  aria-expanded={menu}
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-saffron-400 font-bold text-ink">
                    {(profile?.full_name || user.email || '?').charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-[10rem] truncate">{profile?.full_name || 'Account'}</span>
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-cream-300 bg-cream-50 py-1.5 shadow-lift animate-rise">
                    <div className="border-b border-cream-200 px-4 pb-2 pt-1.5 text-xs text-muted">
                      Signed in as
                      <div className="truncate text-sm font-medium text-ink">{user.email}</div>
                    </div>
                    {isBusiness ? (
                      <Link to="/business/settings" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-cream-200">
                        <Store className="h-4 w-4" /> Store settings
                      </Link>
                    ) : null}
                    <Link to="/account" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-cream-200">
                      <User className="h-4 w-4" /> Account
                    </Link>
                    <button
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-tomato-600 hover:bg-cream-200"
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">
                  Sign in
                </Link>
                <Link to="/signup" className="btn btn-primary">
                  Get started
                </Link>
              </>
            )}
          </div>

          <button
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-cream-200 md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="border-t border-cream-300/60 bg-cream-100 md:hidden animate-rise">
            <div className="container-page flex flex-col gap-1 py-3">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
                  <l.icon className="h-4 w-4" />
                  {l.label}
                </NavLink>
              ))}
              {user ? (
                <>
                  {isBusiness && (
                    <NavLink to="/business/settings" className={navClass}>
                      <Store className="h-4 w-4" /> Store settings
                    </NavLink>
                  )}
                  <NavLink to="/account" className={navClass}>
                    <User className="h-4 w-4" /> Account
                  </NavLink>
                  <button onClick={handleSignOut} className="flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium text-tomato-600">
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link to="/login" className="btn btn-outline">
                    Sign in
                  </Link>
                  <Link to="/signup" className="btn btn-primary">
                    Get started
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>

      <Footer />
    </div>
  )
}

function Footer() {
  return (
    <footer className="mt-24 border-t border-cream-300/60 bg-forest-900 text-cream-200">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="font-display text-2xl font-semibold text-cream-50">
            Last<span className="text-saffron-400">Crumb</span>
          </div>
          <p className="mt-3 max-w-sm text-sm text-cream-300">
            Good food shouldn’t end up in the bin. We connect neighbourhood restaurants and bakeries with people who’ll
            happily take their end-of-day surplus — at a fraction of the price.
          </p>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold text-cream-50">For food lovers</div>
          <ul className="space-y-2 text-sm">
            <li><Link to="/deals" className="hover:text-saffron-400">Browse deals</Link></li>
            <li><Link to="/signup" className="hover:text-saffron-400">Create an account</Link></li>
            <li><Link to="/orders" className="hover:text-saffron-400">My orders</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold text-cream-50">For businesses</div>
          <ul className="space-y-2 text-sm">
            <li><Link to="/signup?role=business" className="hover:text-saffron-400">List your store</Link></li>
            <li><Link to="/business" className="hover:text-saffron-400">Business dashboard</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-cream-300">
        © {new Date().getFullYear()} LastCrumb · Made to waste less
      </div>
    </footer>
  )
}
