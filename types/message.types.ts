export interface ConversationData {
  id: string
  property_id?: string | null
  booking_id?: string | null
  participant_one_id: string
  participant_two_id: string
  status: 'active' | 'archived' | 'blocked'
  created_by?: string | null
  created_at: string
}

export interface MessageData {
  id: string
  conversation_id: string
  sender_id: string
  body: string
  attachment_url?: string | null
  read_at?: string | null
  created_at: string
}

export interface CreateConversationPayload {
  property_id?: string
  booking_id?: string
  participant_one_id: string
  participant_two_id: string
}

/** Page renvoyée par Laravel pour les listes. */
export interface Paginated<T> {
  data: T[]
  last_page: number
  total: number
}
