'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  LayoutList,
  Map as MapIcon,
  MapPin,
  RotateCw,
  X,
} from 'lucide-react'

import { FavoriteButton } from '@/components/favorite-button'
import { AdvancedFilters } from '@/components/filters/advanced-filters'
import { QuickFilters } from '@/components/filters/quick-filters'
import { ListingCard } from '@/components/listing-card'
import { ListingPhoto } from '@/components/listing-photo'
import { MapCanvas } from '@/components/map/map-canvas'
import { ShareModal } from '@/components/share-modal'
import { RatingBadge, ratingWord } from '@/components/property/reviews'
import { Button } from '@/components/ui/button'
import { SelectMenu } from '@/components/ui/select-menu'
import {
  applyFilters,
  defaultFilters,
  filterChips,
  transactions,
  type Filters,
  type Transaction,
} from '@/lib/filters'
import { apiPropertyToListing, formatPrice, hasReviews, priceParts, propertyTypesList, type Listing } from '@/lib/properties'
import { cn } from '@/lib/utils'
import { searchId, useSavedHydration, useSavedStore, type SavedSearch } from '@/stores/useSavedStore'
import { propertyService } from '@/services/property.service'

const types = ['Tout', 'Appartement', 'Villa', 'Maison', 'Terrain', 'Bureau'] as const
const ITEMS_PER_PAGE = 6

type SortMode = 'date' | 'price' | 'price-desc' | 'rating'

const sortOptions: { value: SortMode; label: string }[] = [
  { value: 'date', label: 'Plus récents' },
  { value: 'price', label: 'Prix croissant' },
  { value: 'price-desc', label: 'Prix décroissant' },
  { value: 'rating', label: 'Mieux notés' },
]

export function MapExplorer() {
  const searchParams = useSearchParams()
  const searchLabel = searchParams.get('q')?.trim() || ''
  const searchQuery = searchLabel.toLocaleLowerCase('fr-FR')
  const initialTransaction: Transaction =
    searchParams.get('transaction') === 'À louer'
      ? 'À louer'
      : searchParams.get('transaction') === 'À vendre'
        ? 'À vendre'
        : 'Tout'

  const [properties, setProperties] = useState<Listing[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [filters, setFilters] = useState<Filters>(() => defaultFilters(initialTransaction))
  const [active, setActive] = useState<string | null>(null)
  const [showMapMobile, setShowMapMobile] = useState(false)
  const [mapOpen, setMapOpen] = useState(true)
  const [sortMode, setSortMode] = useState<SortMode>('date')
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [page, setPage] = useState(1)
  const router = useRouter()
  const { searches, addSearch, removeSearch } = useSavedStore()
  useSavedHydration()

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    propertyService
      .getProperties({ per_page: 50 })
      .then((res) => {
        if (cancelled) return
        const raw = res.data?.data || []
        const converted = raw.map(apiPropertyToListing)
        setProperties(converted)
        setStatus('ready')
      })
      .catch((err) => {
        console.warn('Failed to load map properties from API:', err)
        if (cancelled) return
        setProperties([])
        setStatus('error')
        // Le message d'erreur se trouve dans la liste, masquée sur mobile quand la carte est ouverte.
        setShowMapMobile(false)
      })

    return () => {
      cancelled = true
    }
  }, [attempt])

  useEffect(() => {
    const rawTransaction = searchParams.get('transaction')
    const transactionParam: Transaction =
      rawTransaction === 'À louer'
        ? 'À louer'
        : rawTransaction === 'À vendre'
          ? 'À vendre'
          : 'Tout'
    const typeParam = propertyTypesList.find((type) => type === searchParams.get('type'))
    const maxPriceParam = searchParams.get('maxPrice') || searchParams.get('priceMax')

    setFilters((prev) => {
      // Un loyer et un prix de vente ne se comparent pas : le budget repart à zéro.
      const updated =
        prev.transaction === transactionParam
          ? { ...prev }
          : { ...prev, transaction: transactionParam, priceMin: 0, priceMax: null }
      if (typeParam) updated.types = [typeParam]
      if (maxPriceParam && !isNaN(Number(maxPriceParam))) {
        updated.priceMax = Number(maxPriceParam)
      }
      return updated
    })
  }, [searchParams])

  const searched = useMemo(
    () =>
      properties.filter((listing) =>
        [listing.title, listing.city, listing.district, listing.address].some((value) =>
          value?.toLocaleLowerCase('fr-FR').includes(searchQuery),
        ),
      ),
    [properties, searchQuery],
  )

  const filtered = useMemo(() => {
    let result = applyFilters(searched, filters)

    if (sortMode === 'price') result = [...result].sort((a, b) => a.price - b.price)
    if (sortMode === 'price-desc') result = [...result].sort((a, b) => b.price - a.price)
    if (sortMode === 'rating') result = [...result].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))

    return result
  }, [searched, filters, sortMode])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1
  const paginatedListings = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE
    return filtered.slice(start, start + ITEMS_PER_PAGE)
  }, [filtered, page])

  const activeListing = useMemo(
    () => filtered.find((l) => l.slug === active) || properties.find((l) => l.slug === active),
    [filtered, properties, active],
  )
  const chips = filterChips(filters)
  const count = filtered.length
  const heading =
    status === 'loading'
      ? 'Chargement des biens…'
      : status === 'error'
        ? 'Annonces indisponibles'
        : `${count || 'Aucun'} bien${count > 1 ? 's' : ''} ${searchLabel ? `à ${searchLabel}` : count > 1 ? 'disponibles' : 'disponible'}`

  const setTransaction = (t: Transaction) =>
    setFilters((f) => (f.transaction === t ? f : { ...f, transaction: t, priceMin: 0, priceMax: null }))

  const setType = (t: (typeof types)[number]) =>
    setFilters((f) => ({
      ...f,
      types: t === 'Tout' ? [] : f.types.includes(t) ? f.types.filter((x) => x !== t) : [...f.types, t],
    }))

  const currentSearchId = searchId(searchLabel, filters)
  const savedSearch = searches.some((s) => s.id === currentSearchId)

  const toggleSearch = () => {
    if (savedSearch) return removeSearch(currentSearchId)
    const name = [searchLabel, filters.transaction, ...chips.map((c) => c.label)]
      .filter((part) => part && part !== 'Tout')
      .join(' · ')
    addSearch({ id: currentSearchId, name: name || 'Tous les biens', query: searchLabel, filters })
  }

  const applySearch = (search: SavedSearch) => {
    setFilters(search.filters)
    setPage(1)
    const params = new URLSearchParams()
    if (search.query) params.set('q', search.query)
    if (search.filters.transaction !== 'Tout') params.set('transaction', search.filters.transaction)
    router.push(params.size > 0 ? `/carte?${params}` : '/carte')
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-background">
      {/* Top Search & Filter Bar */}
      <div className="border-b border-border bg-card shadow-xs">
        <div className="mx-auto flex w-full max-w-[1700px] flex-wrap items-center gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-1 rounded-full bg-secondary p-1" role="group" aria-label="Transaction">
            {transactions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setTransaction(s)
                  setPage(1)
                }}
                aria-pressed={filters.transaction === s}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200',
                  filters.transaction === s
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {s}
              </button>
            ))}
          </div>

          {searchLabel && (
            <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1.5 text-xs text-muted-foreground">
              <span className="text-foreground font-medium">Lieu :</span>
              <span className="max-w-40 truncate font-semibold text-foreground">{searchLabel}</span>
            </div>
          )}

          <div className="hide-scrollbar flex flex-1 items-center gap-2 overflow-x-auto">
            {types.map((t) => {
              const on = t === 'Tout' ? filters.types.length === 0 : filters.types.includes(t)
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setType(t)
                    setPage(1)
                  }}
                  aria-pressed={on}
                  className={cn(
                    'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200',
                    on
                      ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                      : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                  )}
                >
                  {t}
                </button>
              )
            })}
          </div>

          <AdvancedFilters
            pool={searched}
            ready={status === 'ready'}
            value={filters}
            onChange={(f) => {
              setFilters(f)
              setPage(1)
            }}
            className="ml-auto"
          />
        </div>

        {chips.length > 0 && (
          <div className="mx-auto w-full max-w-[1700px] px-4 pb-3 md:px-6">
            <ul className="hide-scrollbar flex items-center gap-2 overflow-x-auto">
              {chips.map((chip) => (
                <li key={chip.key}>
                  <button
                    type="button"
                    onClick={() => {
                      setFilters(chip.next)
                      setPage(1)
                    }}
                    className="flex shrink-0 items-center gap-1.5 rounded-full bg-secondary py-1 pr-2.5 pl-3 text-xs font-medium text-foreground transition-colors duration-200 hover:bg-secondary/80"
                  >
                    {chip.label}
                    <X className="size-3 text-muted-foreground" aria-hidden="true" />
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setFilters(defaultFilters(filters.transaction))
                    setPage(1)
                  }}
                  className="shrink-0 px-2 text-xs font-semibold text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
                >
                  Tout effacer
                </button>
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* Main Split Layout: Left Panel = Cards Stream, Right Panel = Sticky Map */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* LEFT COLUMN: List & Cards Stream */}
        <aside
          className={cn(
            'flex flex-1 flex-col overflow-y-auto border-r border-border bg-background transition-all duration-300',
            showMapMobile ? 'hidden lg:flex' : 'flex',
            'w-full',
            mapOpen ? 'lg:w-[54%] xl:w-[58%]' : 'border-r-0',
          )}
          aria-label="Liste des biens"
        >
          <div className={cn('flex flex-1 flex-col', !mapOpen && 'lg:mx-auto lg:grid lg:w-full lg:max-w-[1280px] lg:flex-none lg:grid-cols-[296px_minmax(0,1fr)] lg:items-start lg:pl-6')}>
          {!mapOpen && (
            <div className="hidden pt-6 pb-10 lg:block">
              <div className="relative isolate h-44 overflow-hidden rounded-2xl border border-border">
                <MapCanvas listings={filtered} fitOnChange interactive={false} className="size-full" />
                <div className="absolute inset-0 z-[500] flex items-center justify-center bg-card/50">
                  <Button type="button" className="h-11 gap-2 rounded-xl px-5 text-[15px] font-semibold" onClick={() => setMapOpen(true)}>
                    <MapIcon className="size-4" aria-hidden="true" />
                    Voir sur la carte
                  </Button>
                </div>
              </div>
              <QuickFilters
                pool={searched}
                value={filters}
                onChange={(next) => {
                  setFilters(next)
                  setPage(1)
                }}
              />
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 pt-6 pb-4 md:px-6">
            <h1 className="font-display text-2xl leading-tight font-semibold tracking-tight text-foreground md:text-[28px]">
              {heading}
            </h1>
            <div className="flex items-center gap-2">
              {activeListing && <ShareModal listing={activeListing} />}
              <Button
                variant="outline"
                onClick={toggleSearch}
                aria-pressed={savedSearch}
                className="h-11 gap-2 rounded-xl bg-card px-4 text-[15px] font-semibold text-primary"
              >
                <Bookmark className={cn('size-4', savedSearch && 'fill-accent text-accent')} aria-hidden="true" />
                {savedSearch ? 'Recherche enregistrée' : 'Enregistrer la recherche'}
              </Button>
            </div>
          </div>

          {searches.length > 0 && (
            <ul aria-label="Recherches enregistrées" className="flex flex-wrap gap-2 border-b border-border/60 px-4 py-2.5 md:px-6">
              {searches.map((search) => (
                <li key={search.id} className="flex items-center rounded-full bg-secondary text-xs font-medium text-foreground">
                  <button type="button" onClick={() => applySearch(search)} className="max-w-56 truncate py-1 pl-3">
                    {search.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSearch(search.id)}
                    aria-label={`Supprimer la recherche ${search.name}`}
                    className="px-2.5 py-1 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between gap-3 px-4 pb-4 md:px-6">
            <SelectMenu
              label="Trier"
              value={sortMode}
              onChange={(value) => setSortMode(value as SortMode)}
              options={sortOptions}
              className="h-11 min-w-52 rounded-xl border border-input bg-card px-4 text-[15px] font-medium text-foreground"
            />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setMapOpen((open) => !open)}
                className="hidden h-11 gap-2 rounded-xl bg-card px-4 text-[15px] font-semibold text-primary lg:inline-flex"
              >
                <MapIcon className="size-4" aria-hidden="true" />
                {mapOpen ? 'Masquer la carte' : 'Afficher la carte'}
              </Button>
              <div role="group" aria-label="Affichage" className="hidden rounded-full border border-input bg-card p-0.5 sm:flex">
                <ViewButton label="Afficher en liste" active={viewMode === 'list'} onClick={() => setViewMode('list')}>
                  <LayoutList className="size-5" aria-hidden="true" />
                </ViewButton>
                <ViewButton label="Afficher en grille" active={viewMode === 'grid'} onClick={() => setViewMode('grid')}>
                  <Grid2X2 className="size-5" aria-hidden="true" />
                </ViewButton>
              </div>
            </div>
          </div>

          {/* Listings List / Grid */}
          <div className="flex-1 px-4 py-4 md:px-6">
            {status === 'error' ? (
              <div role="alert" className="my-8 flex flex-col items-center gap-4 rounded-2xl bg-secondary px-6 py-14 text-center">
                <div>
                  <p className="text-base font-semibold text-foreground">Les annonces n’ont pas pu être chargées</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Vérifiez votre connexion, puis réessayez. Vos filtres sont conservés.
                  </p>
                </div>
                <Button variant="outline" className="h-11 rounded-xl px-5" onClick={() => setAttempt((n) => n + 1)}>
                  <RotateCw aria-hidden="true" />
                  Réessayer
                </Button>
              </div>
            ) : status === 'loading' ? (
              <div className="flex flex-col gap-4" aria-busy="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton h-56 rounded-2xl" />
                ))}
              </div>
            ) : paginatedListings.length > 0 ? (
              <div
                className={cn(
                  viewMode === 'grid'
                    ? cn('grid grid-cols-1 gap-4 sm:grid-cols-2', !mapOpen && 'xl:grid-cols-3')
                    : 'flex flex-col gap-4',
                )}
              >
                {paginatedListings.map((listing) =>
                  viewMode === 'grid' ? (
                    <div
                      key={listing.slug}
                      onMouseEnter={() => setActive(listing.slug)}
                      onFocus={() => setActive(listing.slug)}
                      className={cn('rounded-2xl', mapOpen && active === listing.slug && 'ring-2 ring-primary')}
                    >
                      <ListingCard listing={listing} />
                    </div>
                  ) : (
                    <ResultRow
                      key={listing.slug}
                      listing={listing}
                      active={mapOpen && active === listing.slug}
                      onActivate={() => setActive(listing.slug)}
                    />
                  ),
                )}
              </div>
            ) : properties.length === 0 ? (
              <p className="my-8 rounded-2xl bg-secondary px-6 py-14 text-center text-sm text-foreground">
                Aucune annonce n’est publiée pour le moment.
              </p>
            ) : (
              <div className="my-12 p-10 text-center rounded-2xl border border-dashed border-border bg-card/30">
                <p className="text-base font-semibold text-foreground">Aucun bien ne correspond à vos filtres</p>
                <p className="mt-1 text-xs text-muted-foreground">Essayez de modifier votre recherche ou vos critères de prix.</p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilters(defaultFilters('Tout'))
                    setPage(1)
                  }}
                  className="mt-4 rounded-full border-border"
                >
                  Réinitialiser les filtres
                </Button>
              </div>
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-auto border-t border-border bg-card/20 px-4 pt-4 pb-20 md:px-6 lg:pb-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-full gap-1 border-border"
                >
                  <ChevronLeft className="size-4" />
                  Précédent
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={cn(
                        'size-8 rounded-full text-xs font-semibold transition-colors',
                        page === p
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-full gap-1 border-border"
                >
                  Suivant
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
          </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: Interactive Full-Height Map */}
        <main
          className={cn(
            'relative isolate h-full flex-1 bg-secondary/30 transition-all duration-300',
            showMapMobile ? 'block' : 'hidden',
            mapOpen ? 'lg:block' : 'lg:hidden',
          )}
        >
          <MapCanvas
            listings={filtered}
            activeSlug={active}
            fitOnChange
            onSelect={setActive}
            className="absolute inset-0 size-full"
          />

          {/* Active Hover Floating Card on Map */}
          {activeListing && (
            <div className="absolute inset-x-4 bottom-20 z-[500] lg:bottom-6 md:left-6 md:right-auto md:w-[360px]">
              <ActiveCard listing={activeListing} onClose={() => setActive(null)} />
            </div>
          )}
        </main>

        {/* Mobile Floating Toggle Button */}
        <div className={cn('fixed bottom-24 left-1/2 z-40 -translate-x-1/2 md:bottom-6 lg:hidden', status === 'error' && 'hidden')}>
          <Button
            onClick={() => setShowMapMobile((v) => !v)}
            className="h-11 gap-2 rounded-full px-5 text-[15px] font-semibold shadow-[0_10px_30px_rgba(22,56,30,0.35)]"
          >
            {showMapMobile ? (
              <LayoutList className="size-4" aria-hidden="true" />
            ) : (
              <MapIcon className="size-4" aria-hidden="true" />
            )}
            {showMapMobile ? 'Voir la liste' : status === 'ready' ? `Voir la carte (${count})` : 'Voir la carte'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function ViewButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex size-10 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
        active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}

function safeText(val: any, fallback: string = ''): string {
  if (typeof val === 'string') return val
  if (val && typeof val === 'object') {
    if (typeof val.name === 'string') return val.name
    if (typeof val.title === 'string') return val.title
  }
  return fallback
}

/** Ligne de résultat : photo carrée, l'essentiel au centre, note et prix à droite. */
function ResultRow({ listing, active, onActivate }: { listing: Listing; active: boolean; onActivate: () => void }) {
  const price = priceParts(listing)
  const facts = [
    listing.beds > 0 && `${listing.beds} ch.`,
    listing.baths > 0 && `${listing.baths} sdb`,
    listing.surface > 0 && `${listing.surface.toLocaleString('fr-FR')} m²`,
  ].filter(Boolean)
  const extras = [...new Set([...listing.features, ...listing.amenities])].slice(0, 3)

  return (
    <article
      onMouseEnter={onActivate}
      onFocus={onActivate}
      className={cn(
        'group relative grid gap-4 rounded-2xl border bg-card p-3 transition-shadow duration-200 hover:shadow-[0_10px_30px_rgba(22,56,30,0.12)] sm:grid-cols-[220px_minmax(0,1fr)]',
        active ? 'border-primary ring-1 ring-primary' : 'border-border',
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-secondary sm:aspect-auto sm:h-[212px]">
        <ListingPhoto src={listing.image} alt="" sizes="(max-width: 640px) 100vw, 220px" />
        {listing.verified && (
          <span className="absolute top-0 left-0 rounded-br-xl bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground">
            Titre vérifié
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-col px-1 pb-1 sm:py-1 sm:pr-2 sm:pl-0">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="line-clamp-2 text-xl leading-snug font-semibold text-foreground">
              <Link
                href={`/biens/${listing.slug}`}
                className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
              >
                {listing.title}
              </Link>
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-[15px] text-muted-foreground">
              <MapPin className="size-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <span className="truncate">
                {listing.district}, {listing.city}
              </span>
            </p>
          </div>
          {hasReviews(listing) && (
            <div className="flex shrink-0 items-center gap-2 text-right">
              <span className="hidden text-[13px] leading-4 text-muted-foreground xl:block">
                <span className="block font-semibold text-primary">{ratingWord(listing.rating)}</span>
                {listing.reviews} avis
              </span>
              <RatingBadge rating={listing.rating} />
            </div>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-4">
          <div className="min-w-0">
            <p className="text-[15px] text-foreground">
              <span className="font-semibold">{listing.type}</span>
              {facts.length > 0 && <span className="text-muted-foreground">, {facts.join(', ')}</span>}
            </p>
            {extras.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {extras.map((name) => (
                  <li key={name} className="rounded-full border border-border px-3 py-1 text-[13px] text-foreground">
                    {name}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="ml-auto text-right text-lg font-semibold whitespace-nowrap text-foreground">
            {price.main}
            <span className="block text-sm font-normal text-muted-foreground">{price.unit ? 'par mois' : listing.status}</span>
          </p>
        </div>
      </div>

      <FavoriteButton slug={listing.slug} className="absolute top-5 right-5 z-10 sm:right-auto sm:left-[184px]" />
    </article>
  )
}

/**
 * Floating Card Overlay on the Map when a Marker is active
 */
function ActiveCard({ listing, onClose }: { listing: Listing; onClose: () => void }) {
  return (
    <div className="relative flex gap-3.5 rounded-2xl border border-border bg-card/95 p-3.5 shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
        <Image
          src={listing.image || '/placeholder.svg'}
          alt={listing.title}
          fill
          sizes="100px"
          className="object-cover"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-foreground">{safeText(listing.title, 'Bien Immobilier')}</p>
          <p className="truncate text-[11px] text-muted-foreground mt-0.5">
            {safeText(listing.district, 'Centre-Ville')}, {safeText(listing.city, 'Goma')}
          </p>
        </div>
        <div className="flex items-end justify-between gap-2 mt-2">
          <p className="font-display text-sm font-bold text-foreground">{formatPrice(listing)}</p>
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href={`/biens/${listing.slug}`} />}
            className="rounded-full h-7 text-xs px-3"
          >
            Voir
          </Button>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer l'aperçu"
        className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-transform hover:scale-110 active:scale-95"
      >
        <X className="size-3" />
      </button>
    </div>
  )
}
