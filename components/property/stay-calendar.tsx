'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { money, plural } from '@/lib/dashboard'
import type { Listing } from '@/lib/properties'
import { formatDay, hasBlockedNight, isoDate, nightsBetween } from '@/lib/stay'
import { cn } from '@/lib/utils'
import { useStay } from './stay-context'

const weekdays = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
const MAX_MONTHS = 18

export function StayCalendar({ listing }: { listing: Listing }) {
  const { today, checkIn, checkOut, clear } = useStay()
  const [offset, setOffset] = useState(0)
  const nights = nightsBetween(checkIn, checkOut)

  if (!today) return <div className="skeleton mt-6 h-[420px] rounded-3xl" aria-hidden="true" />

  const [year, month] = today.split('-').map(Number)

  return (
    <div>
      <div className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-x-6">
        <p role="status" className="text-[15px] text-muted-foreground">
          {nights > 0
            ? `${plural(nights, 'nuit')}, du ${formatDay(checkIn, { day: 'numeric', month: 'long' })} au ${formatDay(checkOut, { day: 'numeric', month: 'long' })}`
            : checkIn
              ? 'Choisissez maintenant votre jour de départ.'
              : 'Choisissez votre jour d’arrivée.'}
        </p>
        {checkIn && (
          <button
            type="button"
            onClick={clear}
            className="h-11 cursor-pointer rounded-lg px-1 text-[15px] font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
          >
            Effacer les dates
          </button>
        )}
      </div>

      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Month listing={listing} year={year} month={month - 1 + offset}>
          <MonthArrow side="previous" disabled={offset === 0} onClick={() => setOffset(offset - 1)} />
          <MonthArrow side="next" className="md:invisible" disabled={offset >= MAX_MONTHS} onClick={() => setOffset(offset + 1)} />
        </Month>
        <Month listing={listing} year={year} month={month + offset} className="hidden md:block">
          <span className="size-10" />
          <MonthArrow side="next" disabled={offset >= MAX_MONTHS} onClick={() => setOffset(offset + 1)} />
        </Month>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        Les jours barrés ont été fermés par le propriétaire. Les réservations déjà confirmées sont vérifiées à l’étape
        suivante.
      </p>
    </div>
  )
}

function Month({
  listing,
  year,
  month,
  className,
  children,
}: {
  listing: Listing
  year: number
  month: number
  className?: string
  children: [React.ReactNode, React.ReactNode]
}) {
  const { today, checkIn, checkOut, blocked, pick } = useStay()
  const first = new Date(Date.UTC(year, month, 1))
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const lead = (first.getUTCDay() + 6) % 7
  const title = first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' })

  return (
    <div role="group" aria-label={title} className={cn('rounded-3xl border border-border bg-card p-3 sm:p-4', className)}>
      <div className="flex items-center justify-between">
        {children[0]}
        <p className="font-semibold text-foreground first-letter:uppercase">{title}</p>
        {children[1]}
      </div>
      <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
        {weekdays.map((name) => (
          <abbr key={name} title={name} className="pb-2 text-[13px] font-medium text-muted-foreground capitalize no-underline">
            {name.slice(0, 2)}
          </abbr>
        ))}
        {Array.from({ length }, (_, i) => {
          const day = isoDate(year, month, i + 1)
          const price = listing.datePrices?.[day] || listing.pricing?.night
          const isBlocked = blocked.has(day)
          const canClose = Boolean(checkIn && !checkOut && day > checkIn && !hasBlockedNight(checkIn, day, blocked))
          const disabled = day < today || (isBlocked && !canClose)
          const isEdge = day === checkIn || day === checkOut
          const isInside = checkOut && day > checkIn && day < checkOut
          return (
            <button
              key={day}
              type="button"
              disabled={disabled}
              onClick={() => pick(day)}
              aria-pressed={Boolean(isEdge || isInside)}
              aria-label={`${formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}${isBlocked ? ', indisponible' : ''}`}
              style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
              className={cn(
                'flex h-12 cursor-pointer flex-col items-center justify-center rounded-lg text-[15px] leading-5 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/40',
                'enabled:hover:bg-secondary disabled:cursor-default disabled:font-normal disabled:text-muted-foreground/60',
                isBlocked && 'line-through',
                isInside && 'rounded-none bg-primary/10',
                isEdge && 'bg-primary text-primary-foreground enabled:hover:bg-primary',
                checkOut && day === checkIn && 'rounded-r-none',
                day === checkOut && 'rounded-l-none',
              )}
            >
              {i + 1}
              {price && !disabled ? (
                <span className={cn('text-[11px] leading-3 font-normal', isEdge ? 'text-white/85' : 'text-muted-foreground')}>
                  {money(price)}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function MonthArrow({
  side,
  disabled,
  onClick,
  className,
}: {
  side: 'previous' | 'next'
  disabled: boolean
  onClick: () => void
  className?: string
}) {
  const Icon = side === 'previous' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      aria-label={side === 'previous' ? 'Mois précédent' : 'Mois suivant'}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex size-10 cursor-pointer items-center justify-center rounded-xl text-foreground outline-none enabled:hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-default disabled:opacity-30',
        className,
      )}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  )
}
