'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

import { TextField } from '@/components/dashboard/dashboard-ui'
import { Button } from '@/components/ui/button'
import { money, plural } from '@/lib/dashboard'
import type { Listing } from '@/lib/properties'
import { addDays, formatDay, MAX_GUESTS, nightsBetween, shortCode, todayIso, type StayDates } from '@/lib/stay'
import { bookingService } from '@/services/booking.service'
import { useAuthStore } from '@/stores/useAuthStore'
import type { BookingData, PriceBreakdown } from '@/types/booking.types'
import {
  actionClass,
  apiErrorMessage,
  FlowError,
  FlowPage,
  FlowSteps,
  isUnauthenticated,
  Lines,
  ListingSummary,
  secondaryClass,
  sectionTitle,
  SignInNotice,
} from './reservation-ui'

type Step = 'stay' | 'quote' | 'held' | 'expired'

const steps = ['Votre séjour', 'Votre devis', 'Confirmation']

export function BookingFlow({ listing, initial }: { listing: Listing; initial: StayDates }) {
  const { user, isAuthenticated, isInitialized } = useAuthStore()
  const [step, setStep] = useState<Step>('stay')
  const [today, setToday] = useState('')
  const [stay, setStay] = useState(initial)
  const [quote, setQuote] = useState<PriceBreakdown | null>(null)
  const [booking, setBooking] = useState<BookingData | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sessionLost, setSessionLost] = useState(false)

  useEffect(() => setToday(todayIso()), [])
  useEffect(() => setSessionLost(false), [user?.id])
  useEffect(() => void window.scrollTo({ top: 0 }), [step])

  // L'API ne garde les dates que quinze minutes tant que la réservation n'est pas confirmée.
  useEffect(() => {
    if (step !== 'held' || booking?.status !== 'pending' || !booking.expires_at) return
    const timer = setTimeout(() => setStep('expired'), Math.max(0, Date.parse(booking.expires_at) - Date.now()))
    return () => clearTimeout(timer)
  }, [step, booking])

  const nights = nightsBetween(stay.checkIn, stay.checkOut)
  const needsSignIn = isInitialized && (!isAuthenticated || sessionLost)

  const run = async (task: () => Promise<void>, fallback: string) => {
    setPending(true)
    setError(null)
    try {
      await task()
    } catch (err) {
      if (isUnauthenticated(err)) {
        setSessionLost(true)
        setError('Connectez-vous pour continuer.')
      } else {
        setError(apiErrorMessage(err, fallback))
      }
    } finally {
      setPending(false)
    }
  }

  const askQuote = (event: React.FormEvent) => {
    event.preventDefault()
    if (nights === 0) return setError('Choisissez un jour d’arrivée et un jour de départ, au moins une nuit plus tard.')
    void run(async () => {
      const dates = { property_id: listing.id!, check_in_date: stay.checkIn, check_out_date: stay.checkOut }
      const availability = await bookingService.checkAvailability(dates)
      if (!availability.is_available) throw new Error('Ce logement n’est pas libre à ces dates. Essayez d’autres jours.')
      // Le devis vient uniquement de l'API : aucun montant n'est estimé ici.
      const result = await bookingService.calculatePrice({ ...dates, guest_count: stay.guests })
      if (!result.success || !result.data) throw new Error('Le devis n’a pas pu être calculé. Réessayez.')
      setQuote(result.data)
      setStep('quote')
    }, 'La disponibilité n’a pas pu être vérifiée. Réessayez.')
  }

  const create = () =>
    run(async () => {
      if (!quote || !user?.id) throw new Error('Connectez-vous pour réserver.')
      const reference = `BK-${stay.checkIn.replace(/-/g, '')}-${shortCode()}`
      const result = await bookingService.createBooking({
        booking_reference: reference,
        property_id: listing.id!,
        client_id: user.id,
        owner_id: listing.ownerId || listing.agentId || user.id,
        check_in_date: stay.checkIn,
        check_out_date: stay.checkOut,
        guest_count: stay.guests,
        total_price: quote.total_price,
      })
      if (!result.data?.id) throw new Error('La réservation n’a pas pu être enregistrée. Réessayez.')
      setBooking(result.data)
      setStep('held')
    }, 'La réservation n’a pas pu être enregistrée. Réessayez.')

  const confirm = () =>
    run(async () => {
      const result = await bookingService.confirmPayment(booking!.id)
      if (result.data) setBooking(result.data)
    }, 'La réservation n’a pas pu être confirmée. Réessayez.')

  const summary = (
    <ListingSummary listing={listing}>
      <div className="mt-5 rounded-2xl border border-input p-4 text-[15px]">
        <div className="grid grid-cols-2 divide-x divide-border">
          <div>
            <p className="font-medium text-foreground">Arrivée</p>
            <p className="mt-0.5 text-muted-foreground">{stay.checkIn ? formatDay(stay.checkIn) : 'À choisir'}</p>
          </div>
          <div className="pl-4">
            <p className="font-medium text-foreground">Départ</p>
            <p className="mt-0.5 text-muted-foreground">{stay.checkOut ? formatDay(stay.checkOut) : 'À choisir'}</p>
          </div>
        </div>
        <div className="mt-3 border-t border-border pt-3">
          <p className="font-medium text-foreground">Voyageurs</p>
          <p className="mt-0.5 text-muted-foreground">{plural(stay.guests, 'personne')}</p>
        </div>
      </div>
      {quote && step !== 'stay' ? (
        <Lines
          items={[
            { label: `${plural(quote.night_count, 'nuit')}, à partir de ${money(quote.base_price_per_night)}`, value: money(quote.nights_total) },
            ...(quote.cleaning_fee > 0 ? [{ label: 'Frais de ménage', value: money(quote.cleaning_fee) }] : []),
            ...(quote.extra_guest_fee > 0 ? [{ label: 'Voyageurs supplémentaires', value: money(quote.extra_guest_fee) }] : []),
            { label: 'Frais de service MBIYO', value: money(quote.service_fee) },
          ]}
          total={{ label: 'Total', value: money(quote.total_price) }}
        />
      ) : (
        <p className="mt-4 text-[15px] text-muted-foreground">Le prix détaillé s’affiche à l’étape suivante.</p>
      )}
      {quote && step !== 'stay' && quote.security_deposit > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          Un dépôt de garantie remboursable de {money(quote.security_deposit)} s’ajoute à ce total.
        </p>
      )}
    </ListingSummary>
  )

  if (step === 'expired') {
    return (
      <FlowPage listing={listing} aside={summary}>
        <h1 className={sectionTitle}>Le délai est passé</h1>
        <p className="mt-3 max-w-[56ch] text-base leading-relaxed text-muted-foreground">
          La réservation n’a pas été confirmée dans les quinze minutes. Les dates sont de nouveau ouvertes à tous.
        </p>
        <Button
          type="button"
          className={`mt-6 ${actionClass}`}
          onClick={() => {
            setBooking(null)
            setError(null)
            setStep('stay')
          }}
        >
          Recommencer
        </Button>
      </FlowPage>
    )
  }

  return (
    <FlowPage
      listing={listing}
      aside={summary}
      steps={<FlowSteps label="Étapes de réservation" steps={steps} current={step === 'stay' ? 0 : step === 'quote' ? 1 : 2} />}
    >
      {needsSignIn && step !== 'held' && (
        <SignInNotice reason="Connectez-vous pour vérifier les disponibilités et réserver ce logement." />
      )}
      <FlowError message={error} />

      {step === 'stay' && (
        <form onSubmit={askQuote} noValidate>
          <h1 className={sectionTitle}>Votre séjour</h1>
          <p className="mt-2 text-base text-muted-foreground">Nous vérifions que le logement est libre avant de calculer le prix.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <TextField
              label="Arrivée"
              type="date"
              required
              min={today || undefined}
              value={stay.checkIn}
              onChange={(event) => {
                const checkIn = event.target.value
                const keep = checkIn && stay.checkOut > checkIn
                setStay({ ...stay, checkIn, checkOut: keep || !checkIn ? stay.checkOut : addDays(checkIn, 1) })
              }}
            />
            <TextField
              label="Départ"
              type="date"
              required
              min={stay.checkIn ? addDays(stay.checkIn, 1) : today || undefined}
              value={stay.checkOut}
              onChange={(event) => setStay({ ...stay, checkOut: event.target.value })}
            />
            <TextField
              label="Voyageurs"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_GUESTS}
              value={stay.guests}
              onChange={(event) =>
                setStay({ ...stay, guests: Math.min(MAX_GUESTS, Math.max(1, Math.trunc(Number(event.target.value)) || 1)) })
              }
            />
          </div>
          <div className="mt-8 flex justify-end">
            <Button type="submit" disabled={pending} className={`w-full sm:w-auto ${actionClass}`}>
              {pending ? 'Vérification…' : 'Voir le devis'}
            </Button>
          </div>
        </form>
      )}

      {step === 'quote' && quote && (
        <>
          <h1 className={sectionTitle}>Votre devis</h1>
          <dl className="mt-6 divide-y divide-border border-y border-border text-base">
            <ReviewRow label="Dates" value={`Du ${formatDay(stay.checkIn)} au ${formatDay(stay.checkOut)}`} onEdit={() => setStep('stay')} />
            <ReviewRow label="Voyageurs" value={plural(stay.guests, 'personne')} onEdit={() => setStep('stay')} />
            {user && <ReviewRow label="Au nom de" value={[user.name, user.email].filter(Boolean).join('\n')} />}
          </dl>
          <h2 className="mt-8 text-lg font-semibold text-foreground">Ce qui se passe ensuite</h2>
          <p className="mt-2 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
            Les dates vous sont gardées quinze minutes, le temps que le propriétaire valide votre paiement. Rien n’est
            prélevé en ligne.
          </p>
          <div className="mt-8 flex justify-end">
            <Button type="button" onClick={create} disabled={pending || needsSignIn} className={`w-full sm:w-auto ${actionClass}`}>
              {pending ? 'Enregistrement…' : 'Réserver ces dates'}
            </Button>
          </div>
        </>
      )}

      {step === 'held' && booking && (
        <>
          <h1 className={sectionTitle}>
            {booking.status === 'confirmed' ? 'Votre réservation est confirmée' : 'Vos dates sont gardées quinze minutes'}
          </h1>
          <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
            {booking.status === 'confirmed'
              ? 'Retrouvez les dates, le montant et l’adresse dans le détail de votre réservation.'
              : 'Réglez le séjour avec le propriétaire : la réservation peut être confirmée dès qu’il a validé votre paiement.'}
          </p>
          <dl className="mt-6 divide-y divide-border border-y border-border text-base">
            <ReviewRow label="Code de réservation" value={booking.booking_reference} />
            <ReviewRow label="Montant" value={money(booking.total_price)} />
          </dl>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {booking.status !== 'confirmed' && (
              <Button type="button" onClick={confirm} disabled={pending} className={actionClass}>
                {pending ? 'Vérification…' : 'Confirmer la réservation'}
              </Button>
            )}
            <Button
              nativeButton={false}
              render={<Link href={`/reservations/${booking.id}`} />}
              variant="outline"
              className={secondaryClass}
            >
              Voir ma réservation
            </Button>
          </div>
        </>
      )}
    </FlowPage>
  )
}

export function ReviewRow({ label, value, onEdit }: { label: string; value: string; onEdit?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0">
        <dt className="font-semibold text-foreground">{label}</dt>
        <dd className="mt-0.5 break-words whitespace-pre-line text-muted-foreground">{value}</dd>
      </div>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Modifier : ${label.toLocaleLowerCase('fr-FR')}`}
          className="h-11 shrink-0 cursor-pointer rounded-lg px-1 text-[15px] font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
        >
          Modifier
        </button>
      )}
    </div>
  )
}
