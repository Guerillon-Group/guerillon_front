import type { ConversationData, MessageData } from '@/types/message.types'

export const otherParticipant = (conversation: ConversationData, userId: string) =>
  conversation.participant_one_id === userId ? conversation.participant_two_id : conversation.participant_one_id

const byDate = (a: MessageData, b: MessageData) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)

/** Messages rangés par conversation, du plus ancien au plus récent. */
export function groupMessages(messages: Record<string, MessageData>) {
  const groups = new Map<string, MessageData[]>()
  for (const message of Object.values(messages).sort(byDate)) {
    const group = groups.get(message.conversation_id)
    if (group) group.push(message)
    else groups.set(message.conversation_id, [message])
  }
  return groups
}

const format = (value: string, options: Intl.DateTimeFormatOptions) => new Date(value).toLocaleString('fr-FR', options)

export const dayKey = (value: string) => new Date(value).toDateString()

export const formatTime = (value: string) => format(value, { hour: '2-digit', minute: '2-digit' })

function daysAgo(value: string) {
  const start = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  return Math.round((start(new Date()) - start(new Date(value))) / 864e5)
}

const withYear = (value: string): Intl.DateTimeFormatOptions =>
  new Date(value).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }

/** Date courte, pour la liste. */
export function formatRecent(value: string) {
  const days = daysAgo(value)
  if (days <= 0) return formatTime(value)
  if (days === 1) return 'Hier'
  if (days < 7) return format(value, { weekday: 'long' })
  return format(value, { day: 'numeric', month: 'short', ...withYear(value) })
}

/** Séparateur de jour, dans le fil. */
export function formatDayTitle(value: string) {
  const days = daysAgo(value)
  if (days <= 0) return 'Aujourd’hui'
  if (days === 1) return 'Hier'
  return format(value, { weekday: 'long', day: 'numeric', month: 'long', ...withYear(value) })
}
