'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Briefcase,
  Building2,
  ChevronDown,
  House,
  LayoutGrid,
  Map as MapIcon,
  RotateCw,
  Sprout,
  TreePalm,
} from 'lucide-react'

import { ListingRail } from '@/components/home/listing-rail'
import { RailCardSkeleton } from '@/components/home/listing-skeleton'
import { RailCard } from '@/components/home/rail-card'
import { Button } from '@/components/ui/button'
import { apiPropertyToListing, type Listing } from '@/lib/properties'
import { cn } from '@/lib/utils'
import { propertyService } from '@/services/property.service'

const PAGE_SIZE = 8

const categories = [
  { id: 'tout', label: 'Tout', icon: LayoutGrid },
  { id: 'Appartement', label: 'Appartements', icon: Building2 },
  { id: 'Villa', label: 'Villas', icon: TreePalm },
  { id: 'Maison', label: 'Maisons', icon: House },
  { id: 'Terrain', label: 'Terrains', icon: Sprout },
  { id: 'Bureau', label: 'Bureaux', icon: Briefcase },
]

const cityOptions = ['Goma', 'Kinshasa', 'Bukavu', 'Lubumbashi']

export function BrowseTabs() {
  const [category, setCategory] = useState('tout')
  const [city, setCity] = useState('')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [properties, setProperties] = useState<Listing[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    propertyService
      .getProperties({ per_page: 30 })
      .then((res) => {
        if (cancelled) return
        setProperties((res.data?.data || []).map(apiPropertyToListing))
        setStatus('ready')
      })
      .catch((err) => {
        console.warn('Failed to load home properties from API:', err)
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [attempt])

  // Les annonces décalent la page en arrivant : on revient à la section demandée (ex. /#confiance).
  useEffect(() => {
    if (status === 'loading' || !window.location.hash) return
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
  }, [status])

  const items = properties.filter(
    (listing) =>
      (category === 'tout' || listing.type === category) &&
      (!city || listing.city.toLocaleLowerCase('fr-FR').includes(city.toLocaleLowerCase('fr-FR'))),
  )
  const verified = properties.filter((listing) => listing.verified)

  return (
    <>
      <section aria-label="Parcourir les biens" className="mx-auto w-full max-w-[1280px] px-4 pt-14 md:px-6 md:pt-20">
        <div className="flex flex-col gap-4 border-b border-border md:flex-row md:items-center md:gap-8">
          <div role="group" aria-label="Type de bien" className="hide-scrollbar flex flex-1 gap-8 overflow-x-auto md:gap-10">
            {categories.map(({ id, label, icon: Icon }) => {
              const selected = id === category
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setCategory(id)
                    setVisible(PAGE_SIZE)
                  }}
                  className={cn(
                    'flex shrink-0 flex-col items-center gap-2 border-b-2 pt-1 pb-3 text-xs font-semibold transition-colors focus-visible:bg-secondary focus-visible:outline-none',
                    selected
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
                  )}
                >
                  <Icon className="size-6" strokeWidth={1.5} aria-hidden="true" />
                  {label}
                </button>
              )
            })}
          </div>

          <label className="relative mb-3 flex h-12 shrink-0 items-center rounded-xl border border-input bg-card focus-within:ring-3 focus-within:ring-ring/30">
            <span className="sr-only">Ville</span>
            <select
              value={city}
              onChange={(event) => {
                setCity(event.target.value)
                setVisible(PAGE_SIZE)
              }}
              className="h-full w-full cursor-pointer appearance-none bg-transparent pr-10 pl-4 text-sm font-semibold text-foreground outline-none"
            >
              <option value="">Toutes les villes</option>
              {cityOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3.5 size-4" aria-hidden="true" />
          </label>
        </div>

        <div aria-busy={status === 'loading'} className="mt-8">
          {status === 'error' ? (
            <div role="alert" className="flex flex-col items-center gap-4 rounded-2xl bg-secondary px-6 py-14 text-center">
              <p className="text-sm text-foreground">Les annonces n’ont pas pu être chargées.</p>
              <Button variant="outline" className="h-11 rounded-xl px-5" onClick={() => setAttempt((n) => n + 1)}>
                <RotateCw aria-hidden="true" />
                Réessayer
              </Button>
            </div>
          ) : status === 'ready' && items.length === 0 ? (
            <p className="rounded-2xl bg-secondary px-6 py-14 text-center text-sm text-foreground">
              Aucun bien ne correspond à cette sélection. Essayez un autre type ou une autre ville.
            </p>
          ) : (
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {status === 'loading'
                ? Array.from({ length: PAGE_SIZE }, (_, i) => (
                    <li key={i}>
                      <RailCardSkeleton />
                    </li>
                  ))
                : items.slice(0, visible).map((listing) => (
                    <li key={listing.slug}>
                      <RailCard listing={listing} />
                    </li>
                  ))}
            </ul>
          )}
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {items.length > visible && (
            <Button
              variant="outline"
              className="h-12 rounded-full px-6 font-semibold"
              onClick={() => setVisible((count) => count + PAGE_SIZE)}
            >
              Voir plus de biens
            </Button>
          )}
          <Button nativeButton={false} render={<Link href="/carte" />} className="h-12 gap-2 rounded-full px-6 font-semibold">
            Afficher la carte
            <MapIcon aria-hidden="true" />
          </Button>
        </div>
      </section>

      {verified.length > 0 && <ListingRail title="Titres fonciers vérifiés" items={verified} />}
    </>
  )
}
