'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

import { TextField } from '@/components/dashboard/dashboard-ui'
import { Button } from '@/components/ui/button'
import { money } from '@/lib/dashboard'
import { formatPrice, listingReference, type Listing } from '@/lib/properties'
import { addDays, formatDay, shortCode, todayIso } from '@/lib/stay'
import { propertySaleService } from '@/services/property-sale.service'
import { useAuthStore } from '@/stores/useAuthStore'
import type { PropertySaleData } from '@/types/property-sale.types'
import { ReviewRow } from './booking-flow'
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

type Step = 'offer' | 'check' | 'sent'

const order: Step[] = ['offer', 'check', 'sent']
const steps = ['Votre offre', 'Vérification', 'Offre envoyée']

export function PurchaseFlow({ listing }: { listing: Listing }) {
  const { user, isAuthenticated, isInitialized } = useAuthStore()
  const [step, setStep] = useState<Step>('offer')
  const [today, setToday] = useState('')
  const [offer, setOffer] = useState(String(listing.price || ''))
  const [deadline, setDeadline] = useState('')
  const [conditions, setConditions] = useState('')
  const [sale, setSale] = useState<PropertySaleData | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sessionLost, setSessionLost] = useState(false)

  useEffect(() => {
    const now = todayIso()
    setToday(now)
    setDeadline(addDays(now, 3))
  }, [])
  useEffect(() => setSessionLost(false), [user?.id])
  useEffect(() => void window.scrollTo({ top: 0 }), [step])

  const amount = Number(offer) || 0
  // Estimation usuelle de 5 %, la même que celle enregistrée par l'API.
  const notaryFees = Math.round(amount * 0.05)
  const needsSignIn = isInitialized && (!isAuthenticated || sessionLost)
  // L'API réserve la validation de l'option au vendeur ou à son agent.
  const isSeller = Boolean(user?.id && [listing.ownerId, listing.agentId].includes(user.id))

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

  const check = (event: React.FormEvent) => {
    event.preventDefault()
    if (amount < 1000) return setError('Indiquez un montant d’au moins 1 000 $.')
    if (!deadline || deadline < today) return setError('Choisissez une date limite de réponse à venir.')
    setError(null)
    setStep('check')
  }

  const send = () =>
    run(async () => {
      if (!user?.id) throw new Error('Connectez-vous pour envoyer votre offre.')
      const seller = listing.ownerId || listing.agentId || user.id
      const result = await propertySaleService.createSale({
        sale_reference: `ACH-${today.replace(/-/g, '')}-${shortCode()}`,
        property_id: listing.id!,
        buyer_id: user.id,
        client_id: user.id,
        seller_id: seller,
        owner_id: seller,
        offer_price: amount,
        total_price: amount,
        option_expiration_date: deadline,
        closing_date: addDays(today, 30),
        conditions: conditions.trim() || undefined,
      })
      if (!result.data?.id) throw new Error('L’offre n’a pas pu être envoyée. Réessayez.')
      setSale(result.data)
      setStep('sent')
    }, 'L’offre n’a pas pu être envoyée. Réessayez.')

  const reserve = () =>
    run(async () => {
      const result = await propertySaleService.confirmDeposit(sale!.id)
      if (result.data) setSale(result.data)
    }, 'L’option n’a pas pu être validée. Réessayez.')

  return (
    <FlowPage
      listing={listing}
      steps={<FlowSteps label="Étapes de l’offre d’achat" steps={steps} current={order.indexOf(step)} />}
      aside={
        <ListingSummary listing={listing}>
          <Lines
            items={[
              { label: 'Prix affiché', value: formatPrice(listing) },
              { label: 'Votre offre', value: money(amount) },
              { label: 'Frais de notaire, estimés à 5 %', value: money(notaryFees) },
              { label: 'Référence', value: listingReference(listing) },
            ]}
            total={{ label: 'Total estimé', value: money(amount + notaryFees) }}
          />
        </ListingSummary>
      }
    >
      {needsSignIn && step !== 'sent' && <SignInNotice reason="Connectez-vous pour envoyer votre offre au vendeur." />}
      <FlowError message={error} />

      {step === 'offer' && (
        <form onSubmit={check} noValidate>
          <h1 className={sectionTitle}>Votre offre</h1>
          <p className="mt-2 text-base text-muted-foreground">Proposez le prix affiché ou un autre montant.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <TextField
              label="Montant proposé, en dollars"
              type="number"
              inputMode="numeric"
              min={1000}
              required
              value={offer}
              onChange={(event) => setOffer(event.target.value)}
            />
            <TextField
              label="Réponse attendue avant le"
              type="date"
              required
              min={today || undefined}
              value={deadline}
              onChange={(event) => setDeadline(event.target.value)}
            />
          </div>
          <div className="mt-5">
            <TextField
              multiline
              label="Vos conditions (facultatif)"
              placeholder="Par exemple : sous réserve de l’obtention d’un prêt."
              value={conditions}
              onChange={(event) => setConditions(event.target.value)}
            />
          </div>
          <div className="mt-8 flex justify-end">
            <Button type="submit" className={`w-full sm:w-auto ${actionClass}`}>
              Vérifier mon offre
            </Button>
          </div>
        </form>
      )}

      {step === 'check' && (
        <>
          <h1 className={sectionTitle}>Vérifiez avant d’envoyer</h1>
          <dl className="mt-6 divide-y divide-border border-y border-border text-base">
            <ReviewRow label="Montant proposé" value={money(amount)} onEdit={() => setStep('offer')} />
            <ReviewRow label="Réponse attendue avant le" value={formatDay(deadline)} onEdit={() => setStep('offer')} />
            {conditions.trim() && <ReviewRow label="Vos conditions" value={conditions.trim()} onEdit={() => setStep('offer')} />}
            {user && <ReviewRow label="Au nom de" value={[user.name, user.email].filter(Boolean).join('\n')} />}
          </dl>
          <p className="mt-6 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
            Le vendeur reçoit votre offre et peut l’accepter ou la refuser. Rien n’est prélevé en ligne.
          </p>
          <div className="mt-8 flex justify-end">
            <Button type="button" onClick={send} disabled={pending || needsSignIn} className={`w-full sm:w-auto ${actionClass}`}>
              {pending ? 'Envoi…' : 'Envoyer mon offre'}
            </Button>
          </div>
        </>
      )}

      {step === 'sent' && sale && (
        <>
          <h1 className={sectionTitle}>
            {sale.status === 'option_reserved' ? 'L’option d’achat est validée' : 'Votre offre est envoyée'}
          </h1>
          <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
            {sale.status === 'option_reserved'
              ? 'Le bien est réservé et n’accepte plus d’autre offre.'
              : `Le vendeur a jusqu’au ${formatDay(deadline)} pour vous répondre. Suivez sa réponse dans votre tableau de bord.`}
          </p>
          <dl className="mt-6 divide-y divide-border border-y border-border text-base">
            <ReviewRow label="Référence du dossier" value={sale.sale_reference} />
            <ReviewRow label="Montant proposé" value={money(sale.offer_price)} />
          </dl>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {isSeller && sale.status !== 'option_reserved' && (
              <Button type="button" onClick={reserve} disabled={pending} className={actionClass}>
                {pending ? 'Validation…' : 'Valider l’option d’achat'}
              </Button>
            )}
            <Button nativeButton={false} render={<Link href="/tableau-de-bord" />} variant="outline" className={secondaryClass}>
              Suivre mon offre
            </Button>
          </div>
        </>
      )}
    </FlowPage>
  )
}
