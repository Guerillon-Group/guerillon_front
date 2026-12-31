import type { ConversationData, CreateConversationPayload, MessageData, Paginated } from '@/types/message.types'
import { apiClient } from './api.service'

async function getPage<T>(path: string, page: number): Promise<Paginated<T>> {
  const response = await apiClient.get<{ data: Paginated<T> }>(path, { params: { page } })
  return response.data.data
}

/** L'API pagine par quinze sans filtre ni tri : on lit toutes les pages, quatre à la fois. */
async function getRest<T>(path: string, from: number, to: number): Promise<T[]> {
  const items: T[] = []
  for (let start = from; start <= to; start += 4) {
    const pages = Array.from({ length: Math.min(4, to - start + 1) }, (_, i) => getPage<T>(path, start + i))
    for (const page of await Promise.all(pages)) items.push(...page.data)
  }
  return items
}

export const messageService = {
  async getConversations(): Promise<ConversationData[]> {
    const first = await getPage<ConversationData>('/conversations', 1)
    return [...first.data, ...(await getRest<ConversationData>('/conversations', 2, first.last_page))]
  },

  /** Lit les messages à partir d'une page ; `total` permet de savoir s'il en manque. */
  async getMessages(fromPage = 1): Promise<{ items: MessageData[]; lastPage: number; total: number }> {
    const first = await getPage<MessageData>('/messages', fromPage)
    const rest = await getRest<MessageData>('/messages', fromPage + 1, first.last_page)
    return { items: [...first.data, ...rest], lastPage: first.last_page, total: first.total }
  },

  async createConversation(payload: CreateConversationPayload): Promise<ConversationData> {
    const response = await apiClient.post<{ data: ConversationData }>('/conversations', payload)
    return response.data.data
  },

  async send(conversationId: string, senderId: string, body: string): Promise<MessageData> {
    const response = await apiClient.post<{ data: MessageData }>('/messages', {
      conversation_id: conversationId,
      sender_id: senderId,
      body,
    })
    return response.data.data
  },

  /** Le destinataire n'a le droit d'envoyer que `read_at`. */
  async markRead(messageId: string, readAt: string): Promise<void> {
    await apiClient.put(`/messages/${messageId}`, { read_at: readAt })
  },

  async getPersonName(userId: string): Promise<string> {
    const response = await apiClient.get<{ data: { name?: string } }>(`/users/${userId}`)
    return response.data.data?.name?.trim() ?? ''
  },
}
