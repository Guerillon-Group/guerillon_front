import { propertyFeaturesList, propertyTypesList, type Listing } from '@/lib/properties'

export type Transaction = 'Tout' | 'À vendre' | 'À louer'

export type Filters = {
  transaction: Transaction
  types: Listing['type'][]
  cities: string[]
  priceMin: number
  /** null = sans limite */
  priceMax: number | null
  /** 0 = indifférent */
  beds: number
  baths: number
  surfaceMin: number
  /** Noms des équipements, tels que l'API les renvoie. */
  amenities: string[]
  labels: string[]
}

export const transactions: Transaction[] = ['Tout', 'À vendre', 'À louer']

export const labelCatalog = [
  {
    id: 'verifie',
    title: 'Dossier vérifié',
    blurb: 'Titre confronté au cadastre et visite réalisée par nos équipes.',
  },
] as const

const mainCities = ['Goma', 'Kinshasa', 'Bukavu', 'Lubumbashi']

/** Compare sans tenir compte des accents ni des majuscules. */
const normalize = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('fr-FR')

const includesName = (list: string[], name: string) => list.some((item) => normalize(item) === normalize(name))

const mergeNames = (base: string[], extra: string[]) =>
  extra.reduce((all, name) => (name && !includesName(all, name) ? [...all, name] : all), base)

/** Choix du modal : les listes connues, complétées par ce que contiennent les annonces. */
export function filterOptions(pool: Listing[]) {
  return {
    types: mergeNames(propertyTypesList, pool.map((l) => l.type)) as Listing['type'][],
    cities: mergeNames(mainCities, pool.map((l) => l.city).filter((city) => city !== 'Ville non précisée')),
    amenities: mergeNames(propertyFeaturesList, pool.flatMap((l) => [...l.features, ...l.amenities])),
  }
}

const isRent = (transaction: Transaction) => transaction === 'À louer'

/** Le budget porte sur le loyer mensuel en location, sur le prix de vente sinon. */
const budgetPool = (transaction: Transaction, pool: Listing[]) =>
  pool.filter((l) => l.status === (isRent(transaction) ? 'À louer' : 'À vendre'))

/** Bornes du curseur. Elles ne servent qu'à l'affichage : sans choix, aucun prix n'est exclu. */
export function priceBounds(transaction: Transaction, pool: Listing[] = []) {
  const rent = isRent(transaction)
  const step = rent ? 50 : 5000
  const highest = Math.max(0, ...budgetPool(transaction, pool).map((l) => l.price))
  return { min: 0, max: Math.ceil((highest || (rent ? 5000 : 500000)) / step) * step, step, rent }
}

export function priceHistogram(transaction: Transaction, pool: Listing[], max: number, buckets = 26) {
  const width = max / buckets
  const counts = Array.from({ length: buckets }, () => 0)

  for (const l of budgetPool(transaction, pool)) {
    const i = Math.min(buckets - 1, Math.floor(l.price / width))
    for (let d = -3; d <= 3; d += 1) {
      const j = i + d
      if (j >= 0 && j < buckets) counts[j] += 1 / (1 + Math.abs(d) * 1.6)
    }
  }

  return counts.map((count, i) => ({ from: i * width, to: (i + 1) * width, count }))
}

export function defaultFilters(transaction: Transaction = 'Tout'): Filters {
  return {
    transaction,
    types: [],
    cities: [],
    priceMin: 0,
    priceMax: null,
    beds: 0,
    baths: 0,
    surfaceMin: 0,
    amenities: [],
    labels: [],
  }
}

const hasBudget = (f: Filters) => f.priceMin > 0 || f.priceMax !== null

export function applyFilters(pool: Listing[], f: Filters) {
  return pool.filter((l) => {
    if (f.transaction !== 'Tout' && l.status !== f.transaction) return false
    if (f.types.length > 0 && !includesName(f.types, l.type)) return false
    if (f.cities.length > 0 && !includesName(f.cities, l.city)) return false

    // en mode « Tout », le budget ne s'applique qu'aux biens à vendre
    if (hasBudget(f) && (f.transaction !== 'Tout' || l.status === 'À vendre')) {
      if (l.price < f.priceMin || (f.priceMax !== null && l.price > f.priceMax)) return false
    }

    if (l.beds < f.beds) return false
    if (l.baths < f.baths) return false
    if (l.surface < f.surfaceMin) return false
    if (f.amenities.some((name) => !includesName([...l.features, ...l.amenities], name))) return false
    if (f.labels.includes('verifie') && !l.verified) return false

    return true
  })
}

export function activeFilterCount(f: Filters) {
  return (f.transaction !== 'Tout' ? 1 : 0) + filterChips(f).length
}

/** Résumé retirable des filtres actifs, affiché sous la barre de recherche. */
export function filterChips(f: Filters): { key: string; label: string; next: Filters }[] {
  const chips: { key: string; label: string; next: Filters }[] = []

  for (const type of f.types) {
    chips.push({ key: `type-${type}`, label: type, next: { ...f, types: f.types.filter((t) => t !== type) } })
  }
  if (hasBudget(f)) {
    const rent = isRent(f.transaction)
    const label =
      f.priceMax === null
        ? `Dès ${formatBudget(f.priceMin, rent)}`
        : f.priceMin > 0
          ? `${formatBudget(f.priceMin, rent)} – ${formatBudget(f.priceMax, rent)}`
          : `Jusqu’à ${formatBudget(f.priceMax, rent)}`
    chips.push({ key: 'price', label, next: { ...f, priceMin: 0, priceMax: null } })
  }
  if (f.beds > 0) chips.push({ key: 'beds', label: `${f.beds}+ chambres`, next: { ...f, beds: 0 } })
  if (f.baths > 0) chips.push({ key: 'baths', label: `${f.baths}+ SDB`, next: { ...f, baths: 0 } })
  if (f.surfaceMin > 0)
    chips.push({ key: 'surface', label: `${f.surfaceMin} m² +`, next: { ...f, surfaceMin: 0 } })

  for (const city of f.cities) {
    chips.push({ key: `city-${city}`, label: city, next: { ...f, cities: f.cities.filter((c) => c !== city) } })
  }
  for (const name of f.amenities) {
    chips.push({ key: `am-${name}`, label: name, next: { ...f, amenities: f.amenities.filter((a) => a !== name) } })
  }
  for (const id of f.labels) {
    const label = labelCatalog.find((l) => l.id === id)?.title ?? id
    chips.push({ key: `lb-${id}`, label, next: { ...f, labels: f.labels.filter((l) => l !== id) } })
  }

  return chips
}

export function formatBudget(value: number, rent: boolean) {
  const formatted = new Intl.NumberFormat('fr-FR').format(value)
  return rent ? `${formatted} $/mois` : `${formatted} $`
}

export const surfaceSteps = [0, 60, 100, 150, 250, 400] as const
