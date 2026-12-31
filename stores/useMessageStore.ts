import { create } from 'zustand'

import { apiPropertyToListing, type Listing } from '@/lib/properties'
import { messageService } from '@/services/message.service'
import { propertyService } from '@/services/property.service'
import type { ConversationData, CreateConversationPayload, MessageData } from '@/types/message.types'

/** Message parti de cet écran et pas encore enregistré par l'API. */
export type Outgoing = { key: string; conversationId: string; body: string; at: string; failed: boolean }

type MessageState = {
  userId: string | null
  status: 'idle' | 'ready' | 'error'
  /** La dernière actualisation a échoué, mais des messages déjà chargés restent affichés. */
  stale: boolean
  syncedAt: number
  lastPage: number
  conversations: ConversationData[]
  messages: Record<string, MessageData>
  outgoing: Outgoing[]
  /** Nom des interlocuteurs ; chaîne vide si l'API n'en donne pas. */
  people: Record<string, string>
  /** Annonces par identifiant ; null si elle n'est plus en ligne. */
  listings: Record<string, Listing | null>

  sync: (userId: string) => Promise<void>
  loadDetails: (people: string[], properties: string[]) => void
  addListing: (listing: Listing) => void
  startConversation: (payload: CreateConversationPayload) => Promise<ConversationData>
  send: (conversationId: string, body: string, retryKey?: string) => Promise<void>
  markRead: (conversationId: string) => Promise<void>
  reset: () => void
}

const empty = {
  userId: null,
  status: 'idle' as const,
  stale: false,
  syncedAt: 0,
  lastPage: 0,
  conversations: [],
  messages: {},
  outgoing: [],
  people: {},
  listings: {},
}

/** Une lecture marquée ici ne doit pas être annulée par une réponse partie juste avant. */
function merge(known: Record<string, MessageData>, items: MessageData[]) {
  const next = { ...known }
  for (const item of items) next[item.id] = item.read_at ? item : { ...item, read_at: known[item.id]?.read_at }
  return next
}

const isMissing = (error: unknown) => (error as { response?: { status?: number } }).response?.status === 404

let running: { userId: string; task: Promise<void> } | null = null
const requested = new Set<string>()
let sequence = 0

export const useMessageStore = create<MessageState>((set, get) => ({
  ...empty,

  sync: (userId) => {
    if (running?.userId === userId) return running.task
    if (get().userId !== userId) {
      get().reset()
      set({ userId })
    }

    const isCurrent = () => get().userId === userId
    const task = (async () => {
      try {
        const { lastPage, messages: before } = get()
        const [conversations, recent] = await Promise.all([
          messageService.getConversations(),
          messageService.getMessages(Math.max(1, lastPage)),
        ])
        if (!isCurrent()) return

        // Dernière page seulement ; si le compte n'y est pas, on relit tout.
        let messages = merge(get().messages, recent.items)
        let pages = recent.lastPage
        if (lastPage <= 1 || Object.keys(messages).length !== recent.total) {
          const all = lastPage <= 1 ? recent : await messageService.getMessages()
          if (!isCurrent()) return
          const current = get().messages
          const sentMeanwhile = Object.values(current).filter((item) => !before[item.id])
          const complete = new Set(all.items.map((item) => item.id))
          const kept = Object.fromEntries(Object.entries(current).filter(([id]) => complete.has(id)))
          messages = merge(merge(kept, all.items), sentMeanwhile)
          pages = all.lastPage
        }
        set((state) => ({
          // Un administrateur reçoit toutes les conversations du site : on ne garde que les siennes.
          conversations: [
            ...conversations.filter((item) => item.participant_one_id === userId || item.participant_two_id === userId),
            ...state.conversations.filter((item) => !conversations.some(({ id }) => id === item.id)),
          ],
          messages,
          lastPage: pages,
          status: 'ready',
          stale: false,
          syncedAt: Date.now(),
        }))
      } catch {
        if (!isCurrent()) return
        set((state) => (state.status === 'ready' ? { stale: true } : { status: 'error' }))
      }
    })().finally(() => {
      if (running?.task === task) running = null
    })
    running = { userId, task }
    return task
  },

  loadDetails: (people, properties) => {
    const once = (key: string, load: () => Promise<void>) => {
      if (requested.has(key)) return
      requested.add(key)
      // Une panne de réseau n'est pas mémorisée : on réessaiera à la prochaine actualisation.
      load().catch(() => requested.delete(key))
    }
    for (const id of people) {
      if (id in get().people) continue
      once(`user:${id}`, async () => {
        const name = await messageService.getPersonName(id).catch((error) => {
          if (isMissing(error)) return ''
          throw error
        })
        set((state) => ({ people: { ...state.people, [id]: name } }))
      })
    }
    for (const id of properties) {
      if (id in get().listings) continue
      once(`property:${id}`, async () => {
        const listing = await propertyService.getProperty(id).then(
          (response) => (response.data ? apiPropertyToListing(response.data) : null),
          (error) => {
            if (isMissing(error)) return null
            throw error
          },
        )
        set((state) => ({ listings: { ...state.listings, [id]: listing } }))
      })
    }
  },

  addListing: (listing) => {
    if (listing.id) set((state) => ({ listings: { ...state.listings, [listing.id!]: listing } }))
  },

  startConversation: async (payload) => {
    const conversation = await messageService.createConversation(payload)
    set((state) => ({ conversations: [conversation, ...state.conversations.filter(({ id }) => id !== conversation.id)] }))
    return conversation
  },

  send: async (conversationId, body, retryKey) => {
    const { userId } = get()
    if (!userId) return
    const key = retryKey ?? `envoi-${++sequence}`
    const entry: Outgoing = { key, conversationId, body, at: new Date().toISOString(), failed: false }
    set((state) => ({ outgoing: [...state.outgoing.filter((item) => item.key !== key), entry] }))
    try {
      const message = await messageService.send(conversationId, userId, body)
      set((state) => ({
        messages: { ...state.messages, [message.id]: message },
        outgoing: state.outgoing.filter((item) => item.key !== key),
      }))
    } catch {
      set((state) => ({ outgoing: state.outgoing.map((item) => (item.key === key ? { ...item, failed: true } : item)) }))
    }
  },

  markRead: async (conversationId) => {
    const { userId, messages } = get()
    const unread = Object.values(messages).filter(
      (item) => item.conversation_id === conversationId && item.sender_id !== userId && !item.read_at,
    )
    if (unread.length === 0) return
    const readAt = new Date().toISOString()
    set((state) => ({
      messages: { ...state.messages, ...Object.fromEntries(unread.map((item) => [item.id, { ...item, read_at: readAt }])) },
    }))
    for (let i = 0; i < unread.length; i += 4) {
      await Promise.allSettled(unread.slice(i, i + 4).map((item) => messageService.markRead(item.id, readAt)))
    }
  },

  reset: () => {
    requested.clear()
    set(empty)
  },
}))

/** Messages reçus et non lus, dans les conversations de l'utilisateur. */
export const selectUnread = (state: MessageState) => {
  const mine = new Set(state.conversations.map(({ id }) => id))
  return Object.values(state.messages).filter(
    (item) => mine.has(item.conversation_id) && item.sender_id !== state.userId && !item.read_at,
  ).length
}
