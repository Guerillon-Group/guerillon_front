'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { MapPin } from 'lucide-react'

import { LoadError, Skeleton } from '@/components/dashboard/dashboard-ui'
import { ListingPhoto } from '@/components/listing-photo'
import { Button } from '@/components/ui/button'
import { groupMessages, otherParticipant } from '@/lib/messages'
import { apiPropertyToListing, priceParts, type Listing } from '@/lib/properties'
import { cn } from '@/lib/utils'
import { bookingService } from '@/services/booking.service'
import { propertyService } from '@/services/property.service'
import { useAuthStore } from '@/stores/useAuthStore'
import { useMessageStore, type Outgoing } from '@/stores/useMessageStore'
import { ConversationList, type ConversationRow } from './conversation-list'
import { Thread } from './thread'

/** Conversation demandée depuis une annonce ou une réservation, créée au premier envoi. */
type Target = { key: string; other: string; propertyId?: string; bookingId?: string }

const NO_TARGET = 'Cette conversation ne peut pas être ouverte. Le bien ou la réservation n’est plus accessible.'

const go = (query: string, replace = false) =>
  window.history[replace ? 'replaceState' : 'pushState'](null, '', `/messages${query}`)

async function findTarget(slug: string | null, bookingId: string | null, userId: string): Promise<{ target: Omit<Target, 'key'>; listing?: Listing }> {
  if (slug) {
    const { data } = await propertyService.getProperty(slug)
    const listing = apiPropertyToListing(data)
    const other = listing.agentId || listing.ownerId
    if (!other || !listing.id) throw new Error(NO_TARGET)
    if (other === userId) throw new Error('Ce bien est le vôtre : les demandes des visiteurs arriveront ici.')
    return { target: { other: String(other), propertyId: listing.id }, listing }
  }
  const { data } = await bookingService.getBooking(bookingId!)
  const other = data.client_id === userId ? data.owner_id : data.client_id
  if (!other || other === userId) throw new Error(NO_TARGET)
  return { target: { other, propertyId: data.property_id || data.property?.id, bookingId: data.id } }
}

export function MessagingCenter() {
  const params = useSearchParams()
  const conversationId = params.get('c')
  const slug = params.get('bien')
  const bookingId = params.get('reservation')
  const targetKey = slug ? `bien:${slug}` : bookingId ? `reservation:${bookingId}` : null

  const userId = useAuthStore((state) => state.user?.id) ?? ''
  const { status, stale, conversations, messages, outgoing, people, listings, syncedAt } = useMessageStore()
  const { sync, loadDetails, addListing, startConversation, send, markRead } = useMessageStore.getState()

  const [target, setTarget] = useState<Target | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState<string | null>(null)

  const ready = status === 'ready'
  const threads = useMemo(() => groupMessages(messages), [messages])

  // Noms et annonces, que la liste des conversations ne contient pas.
  useEffect(() => {
    if (!ready) return
    const mine = conversations.map((item) => otherParticipant(item, userId))
    const properties = conversations.flatMap((item) => item.property_id ?? [])
    loadDetails(target ? [...mine, target.other] : mine, target?.propertyId ? [...properties, target.propertyId] : properties)
  }, [ready, conversations, userId, target, loadDetails, syncedAt])

  useEffect(() => {
    if (!ready || !targetKey) return
    let cancelled = false
    setNotice(null)
    setStartError(null)
    findTarget(slug, bookingId, userId).then(
      ({ target: found, listing }) => {
        if (cancelled) return
        if (listing) addListing(listing)
        // Une seule conversation par bien et par interlocuteur.
        const same = useMessageStore
          .getState()
          .conversations.filter((item) => otherParticipant(item, userId) === found.other && (item.property_id ?? undefined) === found.propertyId)
        const existing = same.find((item) => item.booking_id === found.bookingId) ?? same[0]
        if (existing) go(`?c=${existing.id}`, true)
        else setTarget({ ...found, key: targetKey })
      },
      (error) => {
        if (cancelled) return
        const refused = (error as { response?: unknown; isAxiosError?: boolean }).isAxiosError
        setNotice(refused ? NO_TARGET : (error as Error).message)
        go('', true)
      },
    )
    return () => {
      cancelled = true
    }
  }, [ready, targetKey, slug, bookingId, userId, addListing])

  const conversation = conversations.find((item) => item.id === conversationId)
  const activeTarget = targetKey && target?.key === targetKey ? target : null
  const activeId = conversation?.id
  const activeMessages = (activeId && threads.get(activeId)) || []

  // Ouvrir une conversation la marque comme lue, si l'onglet est bien sous les yeux.
  const newest = activeMessages.at(-1)?.id
  useEffect(() => {
    if (!activeId) return
    const read = () => {
      if (document.visibilityState === 'visible') void markRead(activeId)
    }
    read()
    document.addEventListener('visibilitychange', read)
    return () => document.removeEventListener('visibilitychange', read)
  }, [activeId, newest, markRead])

  const nameOf = (id: string) => people[id] || (id in people ? 'Utilisateur MBIYO' : 'Chargement…')

  const rows: ConversationRow[] = conversations
    .flatMap((item) => {
      const thread = threads.get(item.id) ?? []
      const last = thread.at(-1)
      // Une conversation ouverte par quelqu'un d'autre, sans message, n'a rien à montrer.
      if (!last && item.created_by !== userId) return []
      return {
        id: item.id,
        name: nameOf(otherParticipant(item, userId)),
        listing: item.property_id ? listings[item.property_id] : null,
        preview: last ? `${last.sender_id === userId ? 'Vous : ' : ''}${last.body}` : 'Aucun message',
        at: last?.created_at ?? item.created_at,
        unread: thread.filter((message) => message.sender_id !== userId && !message.read_at).length,
      }
    })
    .sort((a, b) => b.at.localeCompare(a.at))

  if (!ready) {
    return status === 'error' ? (
      <div className="mx-auto w-full max-w-2xl p-6">
        <h1 className="mb-5 font-display text-[28px] font-semibold tracking-tight">Messages</h1>
        <LoadError message="Vos messages n’ont pas pu être chargés." onRetry={() => void sync(userId)} />
      </div>
    ) : (
      <div className="grid flex-1 gap-6 p-5 md:grid-cols-[360px_minmax(0,1fr)]" aria-busy="true">
        <span className="sr-only">Chargement des messages</span>
        <div className="flex flex-col gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
        <Skeleton className="hidden md:block" />
      </div>
    )
  }

  const threadKey = activeId ?? activeTarget?.key
  const opening = Boolean(targetKey && !activeTarget)
  const other = conversation ? otherParticipant(conversation, userId) : activeTarget?.other
  const propertyId = conversation ? conversation.property_id : activeTarget?.propertyId
  const listing = propertyId ? listings[propertyId] : null
  const reservation = conversation ? conversation.booking_id : activeTarget?.bookingId
  const draft = (threadKey && drafts[threadKey]) || ''
  const setDraft = (text: string) => setDrafts((all) => ({ ...all, [threadKey!]: text }))
  const isHost = listing?.ownerId === userId || listing?.agentId === userId

  const submit = async () => {
    const body = draft.trim()
    if (!body || starting || !threadKey) return
    if (activeId) {
      setDraft('')
      return void send(activeId, body)
    }
    if (!activeTarget) return
    setStarting(true)
    setStartError(null)
    try {
      const created = await startConversation({
        property_id: activeTarget.propertyId,
        booking_id: activeTarget.bookingId,
        participant_one_id: userId,
        participant_two_id: activeTarget.other,
      })
      setDraft('')
      void send(created.id, body)
      go(`?c=${created.id}`, true)
    } catch {
      // Le texte reste dans le champ.
      setStartError('Votre message n’est pas parti. Vérifiez votre connexion et réessayez.')
    } finally {
      setStarting(false)
    }
  }

  const starters = isHost
    ? []
    : reservation
      ? ['Bonjour, à quelle heure puis-je arriver ?', 'Bonjour, comment régler le séjour ?']
      : listing?.status === 'À louer'
        ? ['Bonjour, ce bien est-il toujours disponible ?', 'Bonjour, puis-je le visiter cette semaine ?', 'Bonjour, quelles charges s’ajoutent au loyer ?']
        : ['Bonjour, ce bien est-il toujours disponible ?', 'Bonjour, puis-je le visiter cette semaine ?', 'Bonjour, le prix est-il négociable ?']

  const inThread = Boolean(threadKey || opening)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {stale && (
        <p role="status" className="bg-accent/20 px-4 py-2 text-center text-[15px] text-foreground">
          Connexion perdue. Les nouveaux messages arriveront dès son retour.
        </p>
      )}
      <div className={cn('grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] md:grid-cols-[340px_minmax(0,1fr)]', listing && threadKey && 'xl:grid-cols-[360px_minmax(0,1fr)_320px]')}>
        <section aria-label="Conversations" className={cn('min-h-0 flex-col border-r border-border bg-card', inThread ? 'hidden md:flex' : 'flex')}>
          <h1 className="px-4 pt-6 pb-4 font-display text-[28px] leading-tight font-semibold tracking-tight md:px-5">Messages</h1>
          {notice && (
            <p role="status" className="mx-4 mb-4 rounded-xl bg-secondary px-4 py-3 text-[15px] text-primary md:mx-5">
              {notice}
            </p>
          )}
          {rows.length > 0 ? (
            <ConversationList rows={rows} activeId={activeId} onOpen={(id) => go(`?c=${id}`)} />
          ) : (
            <div className="px-4 md:px-5">
              <p className="text-base leading-relaxed text-muted-foreground">
                Aucune conversation pour l’instant. Ouvrez un bien et écrivez à son contact pour en commencer une.
              </p>
              <Button nativeButton={false} render={<Link href="/carte" />} className="mt-5 h-11 rounded-xl px-5 text-[15px] font-semibold">
                Voir les biens
              </Button>
            </div>
          )}
        </section>

        <section aria-label="Conversation ouverte" className={cn('min-h-0 min-w-0 flex-col', inThread ? 'flex' : 'hidden md:flex')}>
          {threadKey && other ? (
            <Thread
              key={threadKey}
              name={nameOf(other)}
              listing={listing}
              userId={userId}
              messages={activeMessages}
              outgoing={outgoing.filter((item) => item.conversationId === activeId)}
              starters={starters}
              draft={draft}
              onDraft={setDraft}
              onSend={submit}
              onRetry={(item: Outgoing) => void send(item.conversationId, item.body, item.key)}
              onBack={() => go('')}
              sending={starting}
              error={startError}
              closed={conversation?.status === 'blocked'}
            />
          ) : opening ? (
            <div className="flex flex-1 flex-col justify-end gap-3 p-6" aria-busy="true">
              <span className="sr-only">Ouverture de la conversation</span>
              <Skeleton className="h-12" />
            </div>
          ) : (
            rows.length > 0 && (
              <p className="m-auto max-w-[36ch] p-6 text-center text-base text-muted-foreground">
                {conversationId ? 'Cette conversation n’existe plus ou ne vous concerne pas.' : 'Choisissez une conversation pour la lire.'}
              </p>
            )
          )}
        </section>

        {listing && threadKey && (
          <aside aria-label="Le bien concerné" className="hidden min-h-0 overflow-y-auto border-l border-border bg-card p-5 xl:block">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-secondary">
              <ListingPhoto src={listing.image} alt="" sizes="280px" />
            </div>
            <h2 className="mt-4 text-lg leading-snug font-semibold text-foreground">{listing.title}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-[15px] text-muted-foreground">
              <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
              {listing.district}, {listing.city}
            </p>
            <p className="mt-4 font-display text-2xl font-semibold tracking-tight">
              {priceParts(listing).main}
              {priceParts(listing).unit && <span className="font-sans text-base font-normal tracking-normal text-muted-foreground"> par mois</span>}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              {reservation && (
                <Button nativeButton={false} render={<Link href={`/reservations/${reservation}`} />} className="h-11 rounded-xl text-[15px] font-semibold">
                  Voir la réservation
                </Button>
              )}
              <Button nativeButton={false} render={<Link href={`/biens/${listing.slug}`} />} variant="outline" className="h-11 rounded-xl border-primary bg-card text-[15px] font-semibold text-primary">
                Voir l’annonce
              </Button>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
