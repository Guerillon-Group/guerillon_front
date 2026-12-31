import { apiClient } from './api.service'

export type ReviewData = { id: string; booking_id: string; rating: number; comment?: string | null }

export const reviewService = {
  /** L'API ne renvoie que les avis écrits par l'utilisateur connecté. */
  async getMine(): Promise<ReviewData[]> {
    const response = await apiClient.get<{ data: { data: ReviewData[] } }>('/reviews')
    return response.data.data?.data ?? []
  },

  async create(payload: {
    booking_id: string
    property_id: string
    reviewer_id: string
    reviewee_id: string
    rating: number
    comment?: string
    type: 'guest_to_host' | 'host_to_guest'
  }): Promise<ReviewData> {
    const response = await apiClient.post<{ data: ReviewData }>('/reviews', payload)
    return response.data.data
  },
}
