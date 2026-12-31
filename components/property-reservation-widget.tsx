'use client'

import { useId, useState } from 'react'
import Link from 'next/link'
import { Calculator, CalendarDays, Minus, Plus } from 'lucide-react'

import { useStay } from '@/components/property/stay-context'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { money, plural } from '@/lib/dashboard'
import { listingReference, priceParts, type Listing } from '@/lib/properties'
import { formatDay, MAX_GUESTS, nightsBetween, stayQuery } from '@/lib/stay'

const cardClass = 'scroll-mt-40 rounded-3xl bg-card p-5 shadow-[0_2px_20px_rgba(22,56,30,0.12)] sm:p-6'
const actionClass = 'h-12 w-full rounded-xl text-base font-semibold'

export function PropertyReservationWidget({ listing }: { listing: Listing }) {
  return (
    <aside id="reserver" aria-label="Réserver ce bien" className="scroll-mt-40 lg:sticky lg:top-40">
      {listing.status === 'À louer' ? <StayCard listing={listing} /> : <PurchaseCard listing={listing} />}
    </aside>
  )
}

function Price({ listing }: { listing: Listing }) {
  const night = listing.status === 'À louer' ? listing.pricing?.night : 0
  const price = priceParts(listing)
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 text-foreground">
      <span className="font-display text-[28px] leading-tight font-semibold tracking-tight">{night ? money(night) : price.main}</span>
      {night ? 'par nuit' : price.unit && 'par mois'}
    </p>
  )
}

function StayCard({ listing }: { listing: Listing }) {
  const { checkIn, checkOut, guests, setGuests } = useStay()
  const nights = nightsBetween(checkIn, checkOut)
  const { pricing } = listing
  const lines = [
    pricing?.night && { label: 'Loyer mensuel affiché', value: money(listing.price) },
    nights > 0 && { label: 'Durée', value: plural(nights, 'nuit') },
    pricing?.cleaning && { label: 'Frais de ménage', value: money(pricing.cleaning) },
    pricing?.deposit && { label: 'Dépôt de garantie', value: money(pricing.deposit) },
  ].filter((line) => typeof line === 'object')

  return (
    <div className={cardClass}>
      <Price listing={listing} />

      <div className="mt-5 rounded-3xl border border-input p-4">
        <div className="grid grid-cols-2 divide-x divide-border">
          <DateLink label="Arrivée" value={checkIn} />
          <DateLink label="Départ" value={checkOut} className="pl-4" />
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <span id="voyageurs" className="text-base font-semibold text-foreground">
            Voyageurs
          </span>
          <div role="group" aria-labelledby="voyageurs" className="flex items-center gap-2">
            <StepButton label="Un voyageur de moins" disabled={guests <= 1} onClick={() => setGuests(guests - 1)}>
              <Minus className="size-4" aria-hidden="true" />
            </StepButton>
            <output className="w-7 text-center font-semibold tabular-nums">{guests}</output>
            <StepButton label="Un voyageur de plus" disabled={guests >= MAX_GUESTS} onClick={() => setGuests(guests + 1)}>
              <Plus className="size-4" aria-hidden="true" />
            </StepButton>
          </div>
        </div>
      </div>

      {lines.length > 0 && <Lines lines={lines} />}

      <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-border pt-4">
        <span className="font-semibold text-foreground">Total</span>
        <span className="text-right text-[15px] text-muted-foreground">Calculé à l’étape suivante</span>
      </div>

      <Button
        nativeButton={false}
        render={<Link href={`/biens/${listing.slug}/reservation${stayQuery({ checkIn, checkOut, guests })}`} />}
        className={`mt-4 ${actionClass}`}
      >
        Réserver
      </Button>
    </div>
  )
}

function PurchaseCard({ listing }: { listing: Listing }) {
  const { hint } = priceParts(listing)
  return (
    <div className={cardClass}>
      <Price listing={listing} />
      <Lines
        lines={[
          ...(hint ? [{ label: 'Prix au mètre carré', value: hint.replace(' le m²', '') }] : []),
          { label: 'Frais de notaire', value: 'En plus' },
          { label: 'Référence', value: listingReference(listing) },
        ]}
      />
      <Button
        nativeButton={false}
        render={<Link href={`/biens/${listing.slug}/reservation`} />}
        className={`mt-6 ${actionClass}`}
      >
        Faire une offre
      </Button>
      <LoanSimulator price={listing.price} />
    </div>
  )
}

function Lines({ lines }: { lines: { label: string; value: string }[] }) {
  return (
    <dl className="mt-5 grid gap-2.5 text-[15px]">
      {lines.map((line) => (
        <div key={line.label} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{line.label}</dt>
          <dd className="text-right font-semibold text-foreground">{line.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function DateLink({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <a
      href="#calendrier"
      className={`rounded-lg outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/30 ${className ?? ''}`}
    >
      <span className="flex items-center gap-2 font-medium text-foreground">
        <CalendarDays className="size-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
        {label}
      </span>
      <span className="mt-1 block text-[15px] text-muted-foreground">{value ? formatDay(value) : 'Choisir'}</span>
    </a>
  )
}

function StepButton({ label, ...props }: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-input text-primary outline-none enabled:hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-default disabled:opacity-35"
      {...props}
    />
  )
}

const RATE = 8.5

function LoanSimulator({ price }: { price: number }) {
  const [deposit, setDeposit] = useState(20)
  const [years, setYears] = useState(15)
  const loan = price * (1 - deposit / 100)
  const monthly = RATE / 100 / 12
  const payment = loan > 0 ? Math.round((loan * monthly) / (1 - Math.pow(1 + monthly, -years * 12))) : 0

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="outline" className={`mt-3 gap-2 border-primary bg-card text-primary ${actionClass}`}>
            <Calculator className="size-5" strokeWidth={1.75} aria-hidden="true" />
            Simuler un crédit
          </Button>
        }
      />
      <DialogContent className="z-[1200] rounded-3xl p-6 sm:max-w-[440px] sm:p-8">
        <DialogTitle className="pr-8 font-display text-2xl font-semibold tracking-tight text-primary">
          Simuler un crédit
        </DialogTitle>
        <DialogDescription className="text-[15px]">
          Pour un bien à {money(price)}, au taux indicatif de 8,5 % par an.
        </DialogDescription>
        <Range label="Apport" display={`${deposit} %, soit ${money(Math.round((price * deposit) / 100))}`} min={5} max={50} value={deposit} onChange={setDeposit} />
        <Range label="Durée" display={`${years} ans`} min={5} max={30} value={years} onChange={setYears} />
        <p className="mt-2 border-t border-border pt-5 text-[15px] text-muted-foreground" role="status">
          Vous paieriez environ
          <span className="block font-display text-3xl font-semibold tracking-tight text-foreground">{money(payment)} par mois</span>
        </p>
      </DialogContent>
    </Dialog>
  )
}

function Range({
  label,
  display,
  onChange,
  ...props
}: { label: string; display: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  const id = useId()
  return (
    <div className="mt-2">
      <div className="flex justify-between text-[15px]">
        <label htmlFor={id} className="font-semibold text-foreground">
          {label}
        </label>
        <span className="text-muted-foreground">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        aria-valuetext={display}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-3 h-6 w-full cursor-pointer accent-primary"
        {...props}
      />
    </div>
  )
}
