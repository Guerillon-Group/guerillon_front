'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Star } from 'lucide-react'

import { FavoriteButton } from '@/components/favorite-button'
import { ListingPhoto } from '@/components/listing-photo'
import { hasReviews, priceParts, type Listing } from '@/lib/properties'
import { cn } from '@/lib/utils'

const MAX_PHOTOS = 5

/** Carte de la grille d'accueil : grande photo à faire défiler, puis l'essentiel en quelques lignes. */
export function RailCard({ listing, preload = false }: { listing: Listing; preload?: boolean }) {
  const [index, setIndex] = useState(0)
  const price = priceParts(listing)
  const photos = listing.gallery.length > 0 ? listing.gallery.slice(0, MAX_PHOTOS) : [listing.image]
  const facts = [
    listing.type,
    listing.beds > 0 && `${listing.beds} ch.`,
    listing.surface > 0 && `${listing.surface} m²`,
  ].filter(Boolean)

  return (
    <article className="group relative">
      <Link
        href={`/biens/${listing.slug}`}
        className="block rounded-[20px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="relative aspect-[20/19] overflow-hidden rounded-[20px] bg-secondary">
          <ListingPhoto
            src={photos[index]}
            alt={`${listing.title}, ${listing.district}, ${listing.city}`}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            preload={preload}
            className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />

          {photos.length > 1 && (
            <span aria-hidden="true" className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {photos.map((photo, i) => (
                <span
                  key={photo + i}
                  className={cn('size-1.5 rounded-full shadow-sm', i === index ? 'bg-white' : 'bg-white/60')}
                />
              ))}
            </span>
          )}

          {listing.verified && (
            <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm">
              Titre vérifié
            </span>
          )}
        </div>

        <div className="mt-3 flex items-start justify-between gap-3">
          <p className="truncate text-[15px] font-semibold text-foreground">
            {listing.district}, {listing.city}
          </p>
          {hasReviews(listing) && (
            <span className="flex shrink-0 items-center gap-1 text-[15px] text-foreground">
              <Star className="size-3.5 fill-accent text-accent" aria-hidden="true" />
              {listing.rating.toFixed(1)}
              <span className="sr-only">sur 5, {listing.reviews} avis</span>
            </span>
          )}
        </div>
        <h3 className="truncate text-[15px] text-muted-foreground">{listing.title}</h3>
        <p className="truncate text-[15px] text-muted-foreground">{facts.join(' · ')}</p>
        <p className="mt-1.5 text-[15px] text-foreground">
          <span className="font-semibold">{price.main}</span>
          {price.unit && ' par mois'}
        </p>
      </Link>

      <FavoriteButton slug={listing.slug} className="absolute top-3 right-3" />

      {photos.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[20/19]">
          <PhotoArrow side="left" hidden={index === 0} onClick={() => setIndex(index - 1)} />
          <PhotoArrow side="right" hidden={index === photos.length - 1} onClick={() => setIndex(index + 1)} />
        </div>
      )}
    </article>
  )
}

function PhotoArrow({ side, hidden, onClick }: { side: 'left' | 'right'; hidden: boolean; onClick: () => void }) {
  if (hidden) return null
  const Icon = side === 'left' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? 'Photo précédente' : 'Photo suivante'}
      className={cn(
        'pointer-events-auto absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-foreground shadow-md transition-opacity duration-200 hover:bg-white focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:opacity-0 sm:group-hover:opacity-100',
        side === 'left' ? 'left-3' : 'right-3',
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  )
}
