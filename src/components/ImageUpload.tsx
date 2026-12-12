import { useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage, uploadImage } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { Spinner } from './ui'

export function ImageUpload({
  value,
  onChange,
  folder,
  aspect = 'aspect-[4/3]',
  label = 'Upload a photo',
  round = false,
}: {
  value: string | null
  onChange: (url: string | null) => void
  folder: string
  aspect?: string
  label?: string
  round?: boolean
}) {
  const { user } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function handle(file: File | undefined) {
    if (!file || !user) return
    setBusy(true)
    try {
      onChange(await uploadImage(file, user.id, folder))
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div
      className={`relative overflow-hidden border-2 border-dashed border-cream-300 bg-cream-100 ${aspect} ${
        round ? 'rounded-full' : 'rounded-2xl'
      }`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        handle(e.dataTransfer.files?.[0])
      }}
    >
      {value ? (
        <>
          <img src={value} alt="" className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-ink/70 text-white hover:bg-ink"
            aria-label="Remove image"
          >
            <X className="h-4 w-4" />
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-muted transition hover:bg-cream-200"
        >
          {busy ? <Spinner /> : <ImagePlus className="h-6 w-6" />}
          {!round && <span>{busy ? 'Uploading…' : label}</span>}
          {!round && !busy && <span className="text-xs">PNG or JPG, up to 5 MB</span>}
        </button>
      )}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => handle(e.target.files?.[0])} />
    </div>
  )
}
