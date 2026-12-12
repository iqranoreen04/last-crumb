import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { errorMessage, supabase } from '@/lib/supabase'
import { Spinner } from '@/components/ui'

export default function Account() {
  const { user, profile, refresh } = useAuth()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setName(profile?.full_name ?? '')
    setPhone(profile?.phone ?? '')
  }, [profile])

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    setBusy(true)
    const { error } = await supabase.from('profiles').update({ full_name: name.trim(), phone: phone.trim() || null }).eq('id', user.id)
    if (!error && password) {
      if (password.length < 8) {
        setBusy(false)
        return toast.error('New password must be at least 8 characters.')
      }
      const { error: pwError } = await supabase.auth.updateUser({ password })
      if (pwError) {
        setBusy(false)
        return toast.error(errorMessage(pwError))
      }
      setPassword('')
    }
    setBusy(false)
    if (error) return toast.error(errorMessage(error))
    await refresh()
    toast.success('Saved')
  }

  return (
    <div className="container-page max-w-xl pt-10">
      <h1 className="text-4xl font-semibold">Account</h1>
      <p className="mt-2 text-muted">{user?.email} · <span className="capitalize">{profile?.role}</span> account</p>
      <form onSubmit={save} className="card mt-8 space-y-5 p-7">
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone <span className="font-normal text-muted">(optional — helps stores reach you)</span></label>
          <input id="phone" type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="pw">New password <span className="font-normal text-muted">(leave blank to keep)</span></label>
          <input id="pw" type="password" autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Save changes</button>
      </form>
    </div>
  )
}
