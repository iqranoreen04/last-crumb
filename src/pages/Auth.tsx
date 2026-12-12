import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { MailCheck, ShoppingBag, Store } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage, isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Role } from '@/lib/types'
import { LogoMark } from '@/components/Logo'
import { Spinner } from '@/components/ui'

function AuthShell({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="container-page grid min-h-[calc(100vh-4rem)] items-center py-12">
      <div className="mx-auto w-full max-w-md animate-rise">
        <div className="mb-8 text-center">
          <LogoMark className="mx-auto h-12 w-12" />
          <h1 className="mt-5 text-4xl font-semibold">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
        </div>
        <div className="card p-7">{children}</div>
      </div>
    </div>
  )
}

function NotConfigured() {
  return isSupabaseConfigured ? null : (
    <p className="mb-4 rounded-xl bg-tomato-100 px-4 py-3 text-sm text-tomato-600">
      Connect Supabase first (see the README) — sign-in won’t work until then.
    </p>
  )
}

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [params] = useSearchParams()
  const navigate = useNavigate()

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) return toast.error(errorMessage(error))
    toast.success('Welcome back!')
    const next = params.get('next')
    const role = data.user?.user_metadata?.role
    navigate(next || (role === 'business' ? '/business' : '/deals'), { replace: true })
  }

  async function forgot() {
    if (!email) return toast.info('Type your email above first, then tap “Forgot password”.')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/account`,
    })
    if (error) return toast.error(errorMessage(error))
    toast.success('Check your inbox for a reset link.')
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        <>
          New here?{' '}
          <Link to="/signup" className="font-semibold text-forest-700 underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <NotConfigured />
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label" htmlFor="password">Password</label>
            <button type="button" onClick={forgot} className="mb-1.5 text-xs font-medium text-forest-700 hover:underline">
              Forgot password?
            </button>
          </div>
          <input id="password" type="password" autoComplete="current-password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn btn-primary w-full py-3" disabled={busy}>
          {busy && <Spinner className="h-4 w-4" />} Sign in
        </button>
      </form>
    </AuthShell>
  )
}

export function Signup() {
  const [params] = useSearchParams()
  const [role, setRole] = useState<Role>(params.get('role') === 'business' ? 'business' : 'customer')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const navigate = useNavigate()

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (password.length < 8) return toast.error('Use at least 8 characters for your password.')
    setBusy(true)
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim(), role },
        emailRedirectTo: `${window.location.origin}${role === 'business' ? '/business/setup' : '/deals'}`,
      },
    })
    setBusy(false)
    if (error) return toast.error(errorMessage(error))
    if (!data.session) {
      setSentTo(email.trim())
      return
    }
    toast.success('Account created!')
    navigate(role === 'business' ? '/business/setup' : '/deals', { replace: true })
  }

  if (sentTo) {
    return (
      <AuthShell title="Check your inbox" subtitle="One more step and you’re in.">
        <div className="flex flex-col items-center text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-forest-50 text-forest-700">
            <MailCheck className="h-7 w-7" />
          </div>
          <p className="mt-4 text-sm text-muted">
            We sent a confirmation link to <span className="font-semibold text-ink">{sentTo}</span>. Open it to activate
            your account, then sign in.
          </p>
          <Link to="/login" className="btn btn-primary mt-6 w-full">Go to sign in</Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Join LastCrumb"
      subtitle={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-forest-700 underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <NotConfigured />
      <div className="mb-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
        {([
          { v: 'customer', icon: ShoppingBag, t: 'I want food', d: 'Find deals nearby' },
          { v: 'business', icon: Store, t: 'I sell food', d: 'Restaurant or bakery' },
        ] as const).map((o) => (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={role === o.v}
            onClick={() => setRole(o.v)}
            className={`rounded-2xl border-2 p-4 text-left transition ${
              role === o.v ? 'border-forest-800 bg-forest-50' : 'border-cream-300 hover:border-ink/30'
            }`}
          >
            <o.icon className={`h-5 w-5 ${role === o.v ? 'text-forest-700' : 'text-muted'}`} />
            <div className="mt-2 text-sm font-semibold">{o.t}</div>
            <div className="text-xs text-muted">{o.d}</div>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">{role === 'business' ? 'Your name (owner/manager)' : 'Your name'}</label>
          <input id="name" required autoComplete="name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" required minLength={8} autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
          <p className="mt-1.5 text-xs text-muted">At least 8 characters.</p>
        </div>
        <button className="btn btn-primary w-full py-3" disabled={busy}>
          {busy && <Spinner className="h-4 w-4" />}
          {role === 'business' ? 'Create store account' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  )
}
