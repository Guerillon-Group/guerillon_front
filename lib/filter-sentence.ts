import { formatBudget, type Filters } from '@/lib/filters'

export type CriterionId = 'type' | 'transaction' | 'lieu' | 'budget' | 'taille' | 'equipements' | 'verification'

/** Un critère de recherche : le morceau de phrase qui le résume et de quoi l'effacer. */
export type Criterion = {
  id: CriterionId
  title: string
  phrase: (f: Filters) => string
  isSet: (f: Filters) => boolean
  cleared: Partial<Filters>
}

const feminine = ['Maison', 'Villa', 'Ferme', 'Résidence']

const lower = (name: string) => name.charAt(0).toLocaleLowerCase('fr-FR') + name.slice(1)

function join(items: string[], word: 'et' | 'ou') {
  if (items.length < 2) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} ${word} ${items[items.length - 1]}`
}

/** Garde la phrase lisible : au-delà de trois choix, les derniers sont comptés. */
function shorten(items: string[], word: 'et' | 'ou', others: string) {
  return items.length > 3 ? join([...items.slice(0, 2), `${items.length - 2} ${others}`], word) : join(items, word)
}

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`

export const criteria: Criterion[] = [
  {
    id: 'type',
    title: 'Quel type de bien ?',
    isSet: (f) => f.types.length > 0,
    phrase: (f) =>
      f.types.length === 0
        ? 'un bien'
        : shorten(f.types.map((t) => `${feminine.includes(t) ? 'une' : 'un'} ${lower(t)}`), 'ou', 'autres types'),
    cleared: { types: [] },
  },
  {
    id: 'transaction',
    title: 'Louer ou acheter ?',
    isSet: (f) => f.transaction !== 'Tout',
    phrase: (f) =>
      ({ Tout: 'à louer ou à acheter', 'À louer': 'à louer', 'À vendre': 'à acheter' })[f.transaction],
    cleared: { transaction: 'Tout', priceMin: 0, priceMax: null },
  },
  {
    id: 'lieu',
    title: 'Dans quelle ville ?',
    isSet: (f) => f.cities.length > 0,
    phrase: (f) => (f.cities.length === 0 ? 'partout en RDC' : `à ${shorten(f.cities, 'ou', 'autres villes')}`),
    cleared: { cities: [] },
  },
  {
    id: 'budget',
    title: 'Pour quel budget ?',
    isSet: (f) => f.priceMin > 0 || f.priceMax !== null,
    phrase: (f) => {
      const rent = f.transaction === 'À louer'
      if (f.priceMax === null) return f.priceMin > 0 ? `à partir de ${formatBudget(f.priceMin, rent)}` : 'sans limite de budget'
      return f.priceMin > 0
        ? `entre ${f.priceMin.toLocaleString('fr-FR')} et ${formatBudget(f.priceMax, rent)}`
        : `jusqu’à ${formatBudget(f.priceMax, rent)}`
    },
    cleared: { priceMin: 0, priceMax: null },
  },
  {
    id: 'taille',
    title: 'De quelle taille ?',
    isSet: (f) => f.beds > 0 || f.baths > 0 || f.surfaceMin > 0,
    phrase: (f) => {
      const parts = [
        f.beds > 0 && plural(f.beds, 'chambre', 'chambres'),
        f.baths > 0 && plural(f.baths, 'salle de bain', 'salles de bain'),
        f.surfaceMin > 0 && `${f.surfaceMin} m²`,
      ].filter((part): part is string => Boolean(part))
      return parts.length === 0 ? 'de toute taille' : `avec au moins ${join(parts, 'et')}`
    },
    cleared: { beds: 0, baths: 0, surfaceMin: 0 },
  },
  {
    id: 'equipements',
    title: 'Avec quels équipements ?',
    isSet: (f) => f.amenities.length > 0,
    phrase: (f) =>
      f.amenities.length === 0
        ? 'quels que soient les équipements'
        : `avec ${shorten(f.amenities.map(lower), 'et', 'autres équipements')}`,
    cleared: { amenities: [] },
  },
  {
    id: 'verification',
    title: 'Faut-il un dossier vérifié ?',
    isSet: (f) => f.labels.length > 0,
    phrase: (f) => (f.labels.length > 0 ? 'au dossier vérifié' : 'vérifié ou non'),
    cleared: { labels: [] },
  },
]
