import { WorldCity, WorldCountry, WorldCurrency, WorldState } from './world.types'

export interface PropertyType {
  id: string
  name: string
  slug: string
  description?: string
}

export interface PropertyCategory {
  id: string
  name: string
  slug: string
  description?: string
}

export interface PropertyFeature {
  id: string
  property_id?: string
  name: string
  slug?: string
}

export interface PropertyImage {
  id: string
  property_id: string
  url: string
  thumbnail?: string
  caption?: string
  is_cover?: boolean
  order?: number
}

export interface PropertyDocument {
  id: string
  property_id: string
  name: string
  url: string
  type?: string
  size?: number
}

export interface PropertyPricing {
  id: string
  property_id: string
  price: number
  currency: string
  period?: string
  deposit_amount?: number
}

export interface PropertyAvailability {
  id: string
  property_id: string
  available_from?: string
  available_to?: string
  is_available: boolean
}

export interface Property {
  id: string
  title: string
  slug: string
  description?: string
  property_type_id?: string
  property_category_id?: string
  agency_id?: string
  owner_id?: string
  agent_id?: string
  transaction_type: 'sale' | 'rent' | 'Acheter' | 'Louer'
  price: number
  currency?: string
  currency_id?: number
  surface_area?: number
  bedrooms?: number
  bathrooms?: number
  rooms?: number
  country_id?: number
  province_id?: number
  city_id?: number
  address?: string
  city?: string
  district?: string
  neighborhood?: string
  latitude?: number
  longitude?: number
  status: 'draft' | 'published' | 'pending' | 'archived' | 'available' | 'sold' | 'rented' | 'suspended'
  is_featured?: boolean
  is_verified?: boolean
  verified?: boolean
  created_by?: string
  type?: PropertyType
  category?: PropertyCategory
  country?: WorldCountry
  province?: WorldState
  city_rel?: WorldCity
  currency_rel?: WorldCurrency
  images?: PropertyImage[]
  features?: PropertyFeature[]
  documents?: PropertyDocument[]
  pricing?: PropertyPricing
  availabilities?: PropertyAvailability[]
  created_at?: string
  updated_at?: string
}

export interface CreatePropertyPayload {
  title: string
  description?: string
  property_type_id?: string
  property_category_id?: string
  agency_id?: string
  owner_id?: string
  agent_id?: string
  transaction_type: string
  price: number
  currency?: string
  currency_id?: number
  surface_area?: number
  area?: number
  land_area?: number
  bedrooms?: number
  bathrooms?: number
  living_rooms?: number
  garages?: number
  parking?: number
  kitchens?: number
  balconies?: number
  offices?: number
  floors?: number
  floor_number?: number
  country_id?: number
  province_id?: number
  city_id?: number
  address?: string
  city?: string
  neighborhood?: string
  district?: string
  postal_code?: string
  feature_ids?: string[]
  contact_name?: string
  contact_phone?: string
  latitude?: number
  longitude?: number
  status?: string
}

export interface PropertyFilters {
  q?: string
  city?: string
  intent?: string
  type?: string
  category?: string
  min_price?: number
  max_price?: number
  my_properties?: boolean
  status?: string
  page?: number
  per_page?: number
}
