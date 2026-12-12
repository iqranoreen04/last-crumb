export type Role = 'customer' | 'business'

export interface Profile {
  id: string
  full_name: string
  role: Role
  phone: string | null
  created_at: string
}

export type BusinessType = 'restaurant' | 'bakery' | 'cafe' | 'grocery'

export interface Business {
  id: string
  owner_id: string
  name: string
  type: BusinessType
  description: string
  address: string
  city: string
  lat: number | null
  lng: number | null
  phone: string | null
  logo_url: string | null
  cover_url: string | null
  created_at: string
}

export type Category = 'meal' | 'bakery' | 'dessert' | 'grocery' | 'surprise_bag' | 'drinks'

export interface Listing {
  id: string
  business_id: string
  title: string
  description: string
  category: Category
  image_url: string | null
  original_price: number
  discounted_price: number
  quantity_total: number
  quantity_available: number
  pickup_start: string
  pickup_end: string
  dietary: string[]
  is_active: boolean
  created_at: string
}

export interface ListingWithBusiness extends Listing {
  business: Business
}

export type OrderStatus = 'reserved' | 'picked_up' | 'cancelled'

export interface Order {
  id: string
  listing_id: string
  business_id: string
  customer_id: string
  quantity: number
  unit_price: number
  original_unit_price: number
  total_price: number
  status: OrderStatus
  pickup_code: string
  created_at: string
  picked_up_at: string | null
  cancelled_at: string | null
}

export interface OrderWithDetails extends Order {
  listing: Listing
  business: Business
}

export interface BusinessOrder extends Order {
  listing: Pick<Listing, 'id' | 'title' | 'image_url' | 'pickup_start' | 'pickup_end'>
  customer: Pick<Profile, 'id' | 'full_name' | 'phone'> | null
}
