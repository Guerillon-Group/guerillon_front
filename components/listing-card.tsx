import Link from 'next/link'

import { FavoriteButton } from '@/components/favorite-button'
import { ListingPhoto } from '@/components/listing-photo'
import { hasReviews, priceParts, type Listing } from '@/lib/properties'

/** Carte encadrée : photo en tête, note, titre, badge et prix aligné à droite. */
export function ListingCard({ listing }: { listing: Listing }) {
  const price = priceParts(listing)

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-shadow duration-300 hover:shadow-[0_10px_30px_rgba(22,56,30,0.12)]">
      <div className="relative aspect-[296/228] overflow-hidden bg-secondary">
        <ListingPhoto
          src={listing.image}
          alt={`${listing.title}, ${listing.district}, ${listing.city}`}
          sizes="(max-width: 640px) 80vw, (max-width: 1024px) 44vw, 25vw"
          className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 px-4 pt-4 pb-5">
        <p className="flex h-6 items-center gap-1.5 text-xs text-muted-foreground">
          {hasReviews(listing) ? (
            <>
              <span className="flex h-6 min-w-8 items-center justify-center rounded-[12px_12px_8px_0] bg-secondary px-1.5 text-sm font-semibold text-primary">
                {listing.rating.toFixed(1)}
              </span>
              {listing.reviews} avis
            </>
          ) : (
            'Nouvelle annonce'
          )}
        </p>

        <h3 className="truncate text-xl font-semibold text-foreground">
          <Link
            href={`/biens/${listing.slug}`}
            className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
          >
            {listing.title}
          </Link>
        </h3>
        <p className="truncate text-sm font-medium text-foreground/80">
          {listing.district}, {listing.city}
        </p>

        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-2xl bg-secondary px-3 py-1 text-sm font-medium text-primary">{listing.status}</span>
          {listing.verified && (
            <span className="rounded-2xl bg-primary px-3 py-1 text-sm font-medium text-primary-foreground">
              Titre vérifié
            </span>
          )}
        </div>

        <p className="mt-auto flex items-baseline justify-end gap-2 pt-2">
          {price.unit && <span className="text-sm text-muted-foreground">par mois</span>}
          <span className="text-lg font-semibold text-foreground">{price.main}</span>
        </p>
      </div>

      <FavoriteButton slug={listing.slug} className="absolute top-4 right-4 z-10" />
    </article>
  )
}
