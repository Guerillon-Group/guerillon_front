import type { DashboardBooking, DashboardPerson, DashboardSale } from '@/types/dashboard.types'
import type { Property } from '@/types/property.types'

export type Tone = 'done' | 'waiting' | 'stopped'

/** Lit un montant de l'API : nombre, « 900.00 » ou « $1,250.00 ». */
export function toAmount(value: unknown): number {
  return Number(String(value ?? '').replace(/[^\d.-]/g, '')) || 0
}

export function money(value: unknown) {
  return `${toAmount(value).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} $`
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count.toLocaleString('fr-FR')} ${count > 1 ? many : one}`
}

// Les dates de séjour sont des jours, pas des instants : on les lit en UTC pour ne pas en décaler un.
function day(value: string, withYear = true) {
  return new Date(value).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: withYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
}

function personName(person?: DashboardPerson | null) {
  return person?.name || [person?.firstname, person?.lastname].filter(Boolean).join(' ')
}

export const bookingStatus: Record<string, [string, Tone]> = {
  pending: ['En attente', 'waiting'],
  confirmed: ['Confirmée', 'done'],
  checked_in: ['Séjour en cours', 'done'],
  checked_out: ['À clôturer', 'waiting'],
  completed: ['Terminée', 'done'],
  cancelled: ['Annulée', 'stopped'],
  expired: ['Expirée', 'stopped'],
  disputed: ['Litige', 'stopped'],
}

const saleStatus: Record<string, [string, Tone]> = {
  pending: ['Offre en attente', 'waiting'],
  accepted: ['Offre acceptée', 'done'],
  option_reserved: ['Option réservée', 'done'],
  notary_pending: ['Chez le notaire', 'waiting'],
  completed: ['Vente conclue', 'done'],
  rejected: ['Offre refusée', 'stopped'],
  cancelled: ['Vente annulée', 'stopped'],
}

export type Operation = {
  id: string
  kind: 'booking' | 'sale'
  title: string
  slug?: string
  /** Page de détail, pour les réservations. */
  href?: string
  detail: string
  amount: string
  status: string
  tone: Tone
  createdAt: string
}

/** Réservations et ventes réunies, de la plus récente à la plus ancienne. */
export function toOperations(bookings: DashboardBooking[] = [], sales: DashboardSale[] = [], buyer: boolean): Operation[] {
  const items: Operation[] = [
    ...bookings.map((item): Operation => {
      const [status, tone] = bookingStatus[item.status] ?? [item.status, 'waiting']
      const person = personName(buyer ? item.owner : item.client)
      const dates = `Du ${day(item.check_in_date, false)} au ${day(item.check_out_date)}`
      return {
        id: `booking-${item.id}`,
        kind: 'booking',
        href: `/reservations/${item.id}`,
        title: item.property?.title || 'Bien retiré',
        slug: item.property?.slug,
        detail: person ? `${dates}, ${buyer ? 'chez' : 'par'} ${person}` : dates,
        amount: money(item.total_price),
        status,
        tone,
        createdAt: item.created_at ?? '',
      }
    }),
    ...sales.map((item): Operation => {
      const [status, tone] = saleStatus[item.status] ?? [item.status, 'waiting']
      const person = personName(buyer ? item.seller : item.buyer)
      const code = item.currency?.code
      const amount = item.agreed_price ?? item.offer_price
      return {
        id: `sale-${item.id}`,
        kind: 'sale',
        title: item.property?.title || 'Bien retiré',
        slug: item.property?.slug,
        detail: person ? `${buyer ? 'Vendu par' : 'Offre de'} ${person}` : buyer ? 'Achat' : 'Vente',
        amount: code && code !== 'USD' ? `${toAmount(amount).toLocaleString('fr-FR')} ${code}` : money(amount),
        status,
        tone,
        createdAt: item.created_at ?? '',
      }
    }),
  ]
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** L'API renomme les statuts à l'enregistrement : published → available, draft → pending, archived → suspended. */
export const propertyStatus: Record<Property['status'], { label: string; tone: Tone; value: string }> = {
  published: { label: 'En ligne', tone: 'done', value: 'published' },
  available: { label: 'En ligne', tone: 'done', value: 'published' },
  draft: { label: 'Hors ligne', tone: 'waiting', value: 'draft' },
  pending: { label: 'Hors ligne', tone: 'waiting', value: 'draft' },
  archived: { label: 'Archivé', tone: 'stopped', value: 'archived' },
  suspended: { label: 'Archivé', tone: 'stopped', value: 'archived' },
  sold: { label: 'Vendu', tone: 'done', value: 'sold' },
  rented: { label: 'Loué', tone: 'done', value: 'rented' },
}

/** Ville et quartier arrivent tantôt en texte, tantôt en objet. */
export function placeName(value: unknown): string {
  if (typeof value === 'object' && value) return String((value as { name?: string }).name ?? '')
  return value ? String(value) : ''
}
