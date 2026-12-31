export type DashboardMetric = {
  key: string
  title: string
  value: string
  change: string
  trend: 'up' | 'down' | 'neutral'
}

export type DashboardQuickStats = {
  properties_published?: number
  properties_sold?: number
  pending_documents?: number
  pending_requests?: number
  total_bookings?: number
  total_purchases?: number
}

export type FinancialOverview = {
  total_earnings?: string
  rent_revenue?: string
  sales_revenue?: string
  sold_count?: number
  rented_count?: number
}

export type DashboardPerson = { name?: string; firstname?: string; lastname?: string }

type DashboardProperty = { title?: string; slug?: string }

export type DashboardBooking = {
  id: string
  status: string
  check_in_date: string
  check_out_date: string
  total_price: string | number
  property?: DashboardProperty | null
  client?: DashboardPerson | null
  owner?: DashboardPerson | null
  created_at?: string
}

export type DashboardSale = {
  id: string
  status: string
  offer_price: string | number
  agreed_price?: string | number | null
  currency?: { code?: string } | null
  property?: DashboardProperty | null
  buyer?: DashboardPerson | null
  seller?: DashboardPerson | null
  created_at?: string
}

/** Réponse de `/dashboard/summary` : les champs « client » pour l'acheteur, les autres pour le propriétaire et l'agent. */
export type DashboardSummaryData = {
  role: 'proprietaire' | 'client'
  profile_status?: string
  metrics: DashboardMetric[]
  quickStats?: DashboardQuickStats
  financialOverview?: FinancialOverview
  ownerBookings?: DashboardBooking[]
  ownerSales?: DashboardSale[]
  clientBookings?: DashboardBooking[]
  clientPurchases?: DashboardSale[]
}
