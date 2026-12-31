'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Mail, MessageCircle, Printer, Star } from 'lucide-react'

import { FormDialog, LoadError, Skeleton, StatusText, TextField } from '@/components/dashboard/dashboard-ui'
import { ListingPhoto } from '@/components/listing-photo'
import { MapCanvas } from '@/components/map/map-canvas'
import { Button } from '@/components/ui/button'
import { bookingStatus, money, plural } from '@/lib/dashboard'
import { apiPropertyToListing, type Listing } from '@/lib/properties'
import { formatDay, nightsBetween } from '@/lib/stay'
import { cn } from '@/lib/utils'
import { bookingService } from '@/services/booking.service'
import { propertyService } from '@/services/property.service'
import { reviewService, type ReviewData } from '@/services/review.service'
import { useAuthStore } from '@/stores/useAuthStore'
import type { BookingData } from '@/types/booking.types'
import { parseApiError } from '@/utils/error.utils'
import { ReviewRow } from './booking-flow'
import { apiErrorMessage, FlowError } from './reservation-ui'

const buttonClass = 'h-11 gap-2 rounded-xl px-5 text-[15px] font-semibold'
const outlineClass = `${buttonClass} border-primary bg-card text-primary`
const cancellable = ['pending', 'confirmed']

const personName = (person?: { name?: string; firstname?: string; lastname?: string } | null) =>
  person?.name || [person?.firstname, person?.lastname].filter(Boolean).join(' ')

export function BookingDetail({ id }: { id: string }) {
  const userId = useAuthStore((state) => state.user?.id)
  const [booking, setBooking] = useState<BookingData | null>(null)
  const [listing, setListing] = useState<Listing | null>(null)
  const [review, setReview] = useState<ReviewData | null | undefined>(undefined)
  const [failure, setFailure] = useState<'missing' | 'offline' | null>(null)
  const [dialog, setDialog] = useState<'cancel' | 'review' | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setFailure(null)
    try {
      const { data } = await bookingService.getBooking(id)
      setBooking(data)
      // Photo, lieu et avis complètent la page : leur absence ne la bloque pas.
      if (data.property?.slug) {
        propertyService.getProperty(data.property.slug).then((res) => setListing(apiPropertyToListing(res.data)), () => {})
      }
      reviewService.getMine().then((mine) => setReview(mine.find((item) => item.booking_id === id) ?? null), () => {})
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status
      setFailure(status === 403 || status === 404 ? 'missing' : 'offline')
    }
  }, [id])

  useEffect(() => void load(), [load])

  const back = (
    <Link
      href="/tableau-de-bord"
      className="inline-flex h-11 items-center gap-2 rounded-lg text-[15px] font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30 print:hidden"
    >
      <ArrowLeft className="size-5" aria-hidden="true" />
      Tableau de bord
    </Link>
  )

  if (failure === 'missing') {
    return (
      <>
        {back}
        <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight">Réservation introuvable</h1>
        <p className="mt-3 text-base text-muted-foreground">Elle n’existe pas, ou elle appartient à un autre compte.</p>
      </>
    )
  }
  if (failure) {
    return (
      <>
        {back}
        <div className="mt-6">
          <LoadError message="La réservation n’a pas pu être chargée." onRetry={load} />
        </div>
      </>
    )
  }
  if (!booking) {
    return (
      <div className="grid gap-5 pt-16" aria-busy="true">
        <span className="sr-only">Chargement de la réservation</span>
        <Skeleton className="h-52" />
        <Skeleton className="h-72" />
      </div>
    )
  }

  const property = booking.property
  const isHost = Boolean(userId && userId === booking.owner_id && userId !== booking.client_id)
  const expired = booking.status === 'pending' && Boolean(booking.expires_at && Date.parse(booking.expires_at) < Date.now())
  const [statusLabel, tone] = expired ? bookingStatus.expired : (bookingStatus[booking.status] ?? [booking.status, 'waiting'])
  const nights = nightsBetween(booking.check_in_date.slice(0, 10), booking.check_out_date.slice(0, 10))
  const other = isHost ? booking.client : booking.owner
  const canCancel = cancellable.includes(booking.status) && !expired
  const canReview = booking.status === 'completed' && !isHost && review === null && Boolean(booking.owner_id && userId)
  const title = property?.title || 'Bien retiré du site'

  const run = async (action: (bookingId: string) => Promise<{ data: BookingData }>) => {
    setPending(true)
    setError(null)
    try {
      const result = await action(booking.id)
      if (result.data) setBooking(result.data)
    } catch (err) {
      setError(apiErrorMessage(err, 'L’action n’a pas abouti. Réessayez.'))
    } finally {
      setPending(false)
    }
  }

  const hostAction = isHost && !expired
    ? {
        pending: { label: 'Valider le paiement', run: bookingService.confirmPayment },
        confirmed: { label: 'Enregistrer l’arrivée', run: bookingService.checkIn },
        checked_in: { label: 'Enregistrer le départ', run: bookingService.checkOut },
      }[booking.status as string]
    : undefined

  const mail = `mailto:?subject=${encodeURIComponent(`Réservation : ${title}`)}&body=${encodeURIComponent(
    [
      title,
      listing && `${listing.district}, ${listing.city}`,
      `Du ${formatDay(booking.check_in_date)} au ${formatDay(booking.check_out_date)}`,
      `Code de réservation : ${booking.booking_reference}`,
    ]
      .filter(Boolean)
      .join('\n'),
  )}`

  return (
    <>
      {back}
      <div className="mt-4">
        <FlowError message={error} />
      </div>

      <section className="grid overflow-hidden rounded-3xl bg-card shadow-[0_2px_20px_rgba(22,56,30,0.1)] sm:grid-cols-[260px_minmax(0,1fr)]">
        <div className="relative min-h-48">
          <ListingPhoto src={listing?.image} alt="" sizes="(max-width: 640px) 100vw, 260px" />
        </div>
        <div className="p-5 sm:p-7">
          <StatusText tone={tone}>{statusLabel}</StatusText>
          <h1 className="mt-2 font-display text-2xl leading-tight font-semibold tracking-tight md:text-[28px]">
            {property?.slug ? (
              <Link href={`/biens/${property.slug}`} className="rounded-sm outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30">
                {title}
              </Link>
            ) : (
              title
            )}
          </h1>
          <dl className="mt-6 grid grid-cols-2 gap-5 min-[520px]:grid-cols-3">
            <DateBlock label="Arrivée" value={booking.check_in_date} />
            <DateBlock label="Départ" value={booking.check_out_date} />
            <div>
              <dt className="text-sm text-muted-foreground">Durée</dt>
              <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{nights}</dd>
              <dd className="text-[15px]">{nights > 1 ? 'nuits' : 'nuit'}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">Détail</h2>
          <dl className="mt-3 divide-y divide-border border-y border-border text-base">
            <ReviewRow label="Montant total" value={money(booking.total_price)} />
            <ReviewRow label="Paiement" value={booking.paid_at ? `Validé le ${formatDay(booking.paid_at)}` : 'Pas encore validé'} />
            {booking.guest_count ? <ReviewRow label="Voyageurs" value={plural(booking.guest_count, 'personne')} /> : null}
            {personName(other) && <ReviewRow label={isHost ? 'Voyageur' : 'Propriétaire'} value={personName(other)} />}
            <ReviewRow label="Code de réservation" value={booking.booking_reference} />
            {booking.cancellation_reason && <ReviewRow label="Motif d’annulation" value={booking.cancellation_reason} />}
            {review && (
              <ReviewRow label="Votre avis" value={`${review.rating} sur 5${review.comment ? `\n${review.comment}` : ''}`} />
            )}
          </dl>
        </div>

        {listing?.lat !== undefined && listing.lng !== undefined && (
          <div className="print:hidden">
            <h2 className="font-display text-xl font-semibold tracking-tight">Où se trouve le bien</h2>
            <p className="mt-1 text-[15px] text-muted-foreground">
              {listing.district}, {listing.city}
            </p>
            <div className="relative isolate mt-3 h-56 overflow-hidden rounded-2xl border border-border">
              <MapCanvas listings={[listing]} activeSlug={listing.slug} center={[listing.lat, listing.lng]} zoom={14} interactive={false} className="size-full" />
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-wrap gap-3 print:hidden">
        {hostAction && (
          <Button type="button" disabled={pending} className={buttonClass} onClick={() => run(hostAction.run)}>
            {pending ? 'Enregistrement…' : hostAction.label}
          </Button>
        )}
        {canReview && (
          <Button type="button" className={buttonClass} onClick={() => setDialog('review')}>
            Donner mon avis
          </Button>
        )}
        {booking.owner_id && booking.client_id && booking.owner_id !== booking.client_id && (
          <Button nativeButton={false} render={<Link href={`/messages?reservation=${booking.id}`} />} variant="outline" className={outlineClass}>
            <MessageCircle className="size-4" aria-hidden="true" />
            {isHost ? 'Écrire au voyageur' : 'Écrire au propriétaire'}
          </Button>
        )}
        <Button type="button" variant="outline" className={outlineClass} onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden="true" />
          Imprimer
        </Button>
        <Button nativeButton={false} render={<a href={mail} />} variant="outline" className={outlineClass}>
          <Mail className="size-4" aria-hidden="true" />
          Partager par e-mail
        </Button>
        {canCancel && (
          <Button type="button" variant="ghost" className={cn(buttonClass, 'text-destructive hover:bg-destructive/5 hover:text-destructive')} onClick={() => setDialog('cancel')}>
            Annuler la réservation
          </Button>
        )}
      </div>

      {dialog === 'cancel' && (
        <CancelDialog
          onClose={() => setDialog(null)}
          onConfirm={async (reason) => {
            const result = await bookingService.cancelBooking(booking.id, reason).catch((err) => {
              throw parseApiError(err)
            })
            if (result.data) setBooking(result.data)
          }}
        />
      )}
      {dialog === 'review' && (
        <ReviewDialog
          onClose={() => setDialog(null)}
          onSend={async (rating, comment) => {
            const created = await reviewService
              .create({
                booking_id: booking.id,
                property_id: booking.property_id || property.id,
                reviewer_id: userId!,
                reviewee_id: booking.owner_id!,
                rating,
                comment: comment || undefined,
                type: 'guest_to_host',
              })
              .catch((err) => {
                throw parseApiError(err)
              })
            setReview(created)
          }}
        />
      )}
    </>
  )
}

function DateBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{formatDay(value, { day: 'numeric' })}</dd>
      <dd className="text-[15px]">{formatDay(value, { month: 'long', year: 'numeric' })}</dd>
    </div>
  )
}

function CancelDialog({ onClose, onConfirm }: { onClose: () => void; onConfirm: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState('')
  return (
    <FormDialog
      destructive
      title="Annuler cette réservation ?"
      description="Les dates seront rouvertes aux autres voyageurs. Vous ne pourrez pas revenir en arrière."
      submitLabel="Annuler la réservation"
      pendingLabel="Annulation…"
      closeLabel="La garder"
      onClose={onClose}
      onSubmit={() => onConfirm(reason.trim())}
    >
      <TextField multiline label="Motif (facultatif)" maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} />
    </FormDialog>
  )
}

function ReviewDialog({ onClose, onSend }: { onClose: () => void; onSend: (rating: number, comment: string) => Promise<void> }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  return (
    <FormDialog
      title="Comment s’est passé votre séjour ?"
      description="Votre avis sera visible sur la page du bien, avec votre nom."
      submitLabel="Publier mon avis"
      pendingLabel="Publication…"
      onClose={onClose}
      onSubmit={async () => {
        if (!rating) throw { message: 'Choisissez une note de 1 à 5.' }
        await onSend(rating, comment.trim())
      }}
    >
      <fieldset>
        <legend className="text-sm font-semibold">Votre note</legend>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((score) => (
            <label key={score} className="cursor-pointer rounded-lg p-1.5 has-focus-visible:ring-3 has-focus-visible:ring-ring/30">
              <input type="radio" name="note" value={score} checked={rating === score} onChange={() => setRating(score)} className="sr-only" />
              <Star className={cn('size-8', score <= rating ? 'fill-accent text-accent' : 'text-primary/30')} aria-hidden="true" />
              <span className="sr-only">{score} sur 5</span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextField multiline label="Votre commentaire (facultatif)" value={comment} onChange={(event) => setComment(event.target.value)} />
    </FormDialog>
  )
}
