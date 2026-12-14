import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export { resolveImageUrl } from '../utils/resolveImageUrl.utils'

/** Date locale au format AAAA-MM-JJ (évite le décalage UTC de toISOString). */
export function localDateString(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** « Quartier, Ville » sans inventer de valeur quand l'une des deux manque. */
export function formatLocation(district?: unknown, city?: unknown): string {
  const parts = [district, city].filter((v): v is string => typeof v === 'string' && v.trim() !== '')
  return parts.length ? parts.join(', ') : 'Localisation non renseignée'
}
