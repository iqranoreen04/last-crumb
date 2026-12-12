import { Link } from 'react-router-dom'
import { Clock, MapPin } from 'lucide-react'
import type { ListingWithBusiness } from '@/lib/types'
import { categoryEmoji, discountPct, money, pickupWindow, timeStatus } from '@/lib/format'
import { FoodImage } from './ui'

export function ListingCard({ listing, distance }: { listing: ListingWithBusiness; distance?: string }) {
  const pct = discountPct(listing.original_price, listing.discounted_price)
  const status = timeStatus(listing.pickup_start, listing.pickup_end)
  const soldOut = listing.quantity_available === 0
  const low = !soldOut && listing.quantity_available <= 3

  return (
    <Link
      to={`/deals/${listing.id}`}
      className="group card flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <FoodImage
          src={listing.image_url}
          alt={listing.title}
          emoji={categoryEmoji(listing.category)}
          className="transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 rounded-full bg-tomato-500 px-2.5 py-1 text-xs font-bold text-white shadow">
          −{pct}%
        </div>
        {(soldOut || low) && (
          <div
            className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold shadow ${
              soldOut ? 'bg-ink text-cream-50' : 'bg-cream-50 text-tomato-600'
            }`}
          >
            {soldOut ? 'Sold out' : `Only ${listing.quantity_available} left`}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/60 to-transparent p-3 pt-8">
          {listing.business.logo_url ? (
            <img src={listing.business.logo_url} alt="" className="h-7 w-7 rounded-full border-2 border-white object-cover" />
          ) : (
            <div className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-forest-800 text-xs font-bold text-cream-50">
              {listing.business.name.charAt(0)}
            </div>
          )}
          <span className="truncate text-sm font-semibold text-white">{listing.business.name}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="line-clamp-2 font-sans text-base font-semibold leading-snug">{listing.title}</h3>
        <div className="flex flex-col gap-1.5 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            {pickupWindow(listing.pickup_start, listing.pickup_end)}
          </span>
          {(distance || listing.business.city) && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {[distance, listing.business.city].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>
        <div className="mt-auto flex items-end justify-between pt-1">
          <span
            className={`text-xs font-semibold ${
              status.tone === 'urgent' ? 'text-tomato-600' : status.tone === 'ended' ? 'text-muted' : 'text-forest-500'
            }`}
          >
            {status.label}
          </span>
          <div className="text-right">
            <div className="text-xs text-muted line-through">{money(listing.original_price)}</div>
            <div className="font-display text-xl font-semibold text-forest-800">{money(listing.discounted_price)}</div>
          </div>
        </div>
      </div>
    </Link>
  )
}

export function ListingCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-3 w-1/2" />
        <div className="skeleton h-6 w-1/3" />
      </div>
    </div>
  )
}
