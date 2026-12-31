/** Dates de séjour au format AAAA-MM-JJ, lues en UTC pour ne jamais décaler un jour. */
export type StayDates = { checkIn: string; checkOut: string; guests: number }

const DAY = 86400000
const PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const isoDate = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10)

export function todayIso() {
  const now = new Date()
  return isoDate(now.getFullYear(), now.getMonth(), now.getDate())
}

export const addDays = (iso: string, count: number) => new Date(Date.parse(iso) + count * DAY).toISOString().slice(0, 10)

export function nightsBetween(checkIn: string, checkOut: string) {
  const nights = Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / DAY)
  return nights > 0 ? nights : 0
}

/** Accepte aussi les dates complètes renvoyées par l'API. */
export function formatDay(value: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const text = new Date(value.slice(0, 10)).toLocaleDateString('fr-FR', { ...options, timeZone: 'UTC' })
  // « 1er janvier », mais « 1 » seul quand le jour est affiché sans le mois.
  return options.month ? text.replace(/(^|\s)1(?=\s)/, '$11er') : text
}

/** Le jour du départ n'est pas une nuit : il peut être bloqué. */
export function hasBlockedNight(checkIn: string, checkOut: string, blocked: ReadonlySet<string>) {
  for (let day = checkIn; day < checkOut; day = addDays(day, 1)) if (blocked.has(day)) return true
  return false
}

export function stayQuery({ checkIn, checkOut, guests }: StayDates) {
  const params = new URLSearchParams()
  if (checkIn && checkOut) {
    params.set('arrivee', checkIn)
    params.set('depart', checkOut)
  }
  if (guests > 1) params.set('voyageurs', String(guests))
  return params.size > 0 ? `?${params}` : ''
}

type Param = string | string[] | undefined

export function readStayQuery(params: Record<string, Param>): StayDates {
  const text = (value: Param) => (typeof value === 'string' ? value : '')
  const valid = (value: string) => PATTERN.test(value) && !Number.isNaN(Date.parse(value))
  const checkIn = text(params.arrivee)
  const checkOut = text(params.depart)
  const guests = Math.trunc(Number(text(params.voyageurs)))
  const ok = valid(checkIn) && valid(checkOut) && checkIn < checkOut
  return {
    checkIn: ok ? checkIn : '',
    checkOut: ok ? checkOut : '',
    guests: guests >= 1 && guests <= MAX_GUESTS ? guests : 1,
  }
}

export const MAX_GUESTS = 10

/** Fin de référence lisible ; crypto.randomUUID n'existe pas hors HTTPS. */
export const shortCode = () => Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0')
