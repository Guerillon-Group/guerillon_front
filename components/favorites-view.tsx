'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Heart } from 'lucide-react'

import { LoadError, Skeleton } from '@/components/dashboard/dashboard-ui'
import { ListingCard } from '@/components/listing-card'
import { Button } from '@/components/ui/button'
import { plural } from '@/lib/dashboard'
import { apiPropertyToListing, type Listing } from '@/lib/properties'
import { propertyService } from '@/services/property.service'
import { useSavedHydration, useSavedStore } from '@/stores/useSavedStore'

type Entry = Listing | 'missing' | 'failed'

export function FavoritesView() {
  useSavedHydration()
  const favorites = useSavedStore((state) => state.favorites)
  const toggleFavorite = useSavedStore((state) => state.toggleFavorite)
  const [ready, setReady] = useState(false)
  const [entries, setEntries] = useState<Record<string, Entry>>({})

  useEffect(() => {
    if (useSavedStore.persist.hasHydrated()) setReady(true)
    return useSavedStore.persist.onFinishHydration(() => setReady(true))
  }, [])

  // Chaque bien n'est demandé qu'une fois : en retirer un ne recharge pas les autres.
  useEffect(() => {
    if (!ready) return
    for (const slug of favorites.filter((item) => !entries[item])) {
      propertyService
        .getProperty(slug)
        .then((res): Entry => (res.data ? apiPropertyToListing(res.data) : 'missing'))
        .catch((err): Entry => (err.response?.status === 404 ? 'missing' : 'failed'))
        .then((entry) => setEntries((all) => ({ ...all, [slug]: entry })))
    }
  }, [ready, favorites, entries])

  const title = <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight md:text-[34px]">Mes favoris</h1>

  if (ready && favorites.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center md:py-24">
        <Heart className="size-16 text-accent" strokeWidth={1.25} aria-hidden="true" />
        <h1 className="mt-6 font-display text-[28px] leading-tight font-semibold tracking-tight">Vous n’avez pas encore de favori</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Touchez le cœur d’une annonce pour la retrouver ici.
        </p>
        <Button nativeButton={false} render={<Link href="/carte" />} className="mt-7 h-12 rounded-xl px-6 text-base font-semibold">
          Voir les biens
        </Button>
      </div>
    )
  }

  // Le plus récent d'abord.
  const slugs = [...favorites].reverse()
  const missing = slugs.filter((slug) => entries[slug] === 'missing')
  const failed = slugs.filter((slug) => entries[slug] === 'failed')

  return (
    <>
      {title}
      <p className="mt-2 text-base text-muted-foreground">
        {ready ? `${plural(favorites.length, 'bien')}, conservés dans ce navigateur.` : 'Chargement…'}
      </p>

      {failed.length > 0 && (
        <div className="mt-6">
          <LoadError
            message={`${plural(failed.length, 'favori')} n’${failed.length > 1 ? 'ont' : 'a'} pas pu être chargé${failed.length > 1 ? 's' : ''}.`}
            onRetry={() => setEntries((all) => Object.fromEntries(Object.entries(all).filter(([, entry]) => entry !== 'failed')))}
          />
        </div>
      )}
      {missing.length > 0 && (
        <p className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary px-5 py-4 text-[15px]">
          {missing.length > 1 ? `${missing.length} biens ne sont plus en ligne.` : 'Un bien n’est plus en ligne.'}
          <button
            type="button"
            onClick={() => missing.forEach(toggleFavorite)}
            className="h-11 cursor-pointer rounded-lg px-1 font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
          >
            {missing.length > 1 ? 'Les retirer de la liste' : 'Le retirer de la liste'}
          </button>
        </p>
      )}

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {slugs.map((slug) => {
          const entry = entries[slug]
          if (entry === 'missing' || entry === 'failed') return null
          return <li key={slug}>{entry ? <ListingCard listing={entry} /> : <Skeleton className="h-[430px]" />}</li>
        })}
      </ul>
    </>
  )
}
