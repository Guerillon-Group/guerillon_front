import { House } from 'lucide-react'

import { ListingPhoto } from '@/components/listing-photo'
import type { Listing } from '@/lib/properties'
import { cn } from '@/lib/utils'

/** Vignette du bien : c'est elle qui distingue les conversations, l'API ne donnant pas de portrait. */
export function ListingThumb({ listing, className }: { listing?: Listing | null; className?: string }) {
  const hasPhoto = listing?.image && !listing.image.includes('placeholder')
  return (
    <span className={cn('relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary text-primary/50 [&_span_span]:hidden', className)}>
      {hasPhoto ? <ListingPhoto src={listing.image} alt="" sizes="64px" /> : <House className="size-6" strokeWidth={1.5} aria-hidden="true" />}
    </span>
  )
}
