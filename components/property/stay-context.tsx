'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'

import type { Listing } from '@/lib/properties'
import { hasBlockedNight, todayIso, type StayDates } from '@/lib/stay'

type StayState = StayDates & {
  /** Vide pendant le rendu serveur, dont le jour peut différer de celui du visiteur. */
  today: string
  blocked: ReadonlySet<string>
  pick: (day: string) => void
  clear: () => void
  setGuests: (count: number) => void
}

const StayContext = createContext<StayState | null>(null)

/** Partage les dates choisies entre le calendrier et la carte de réservation. */
export function StayProvider({ listing, children }: { listing: Listing; children: React.ReactNode }) {
  const [today, setToday] = useState('')
  const [range, setRange] = useState({ checkIn: '', checkOut: '' })
  const [guests, setGuests] = useState(1)
  const blocked = useMemo(() => new Set(listing.blockedDates), [listing.blockedDates])

  useEffect(() => setToday(todayIso()), [])

  const pick = (day: string) =>
    setRange(({ checkIn, checkOut }) => {
      const closing = checkIn && !checkOut && day > checkIn && !hasBlockedNight(checkIn, day, blocked)
      if (closing) return { checkIn, checkOut: day }
      return blocked.has(day) ? { checkIn, checkOut } : { checkIn: day, checkOut: '' }
    })

  return (
    <StayContext
      value={{ ...range, guests, today, blocked, pick, setGuests, clear: () => setRange({ checkIn: '', checkOut: '' }) }}
    >
      {children}
    </StayContext>
  )
}

export function useStay() {
  const state = useContext(StayContext)
  if (!state) throw new Error('useStay doit être utilisé dans StayProvider')
  return state
}
