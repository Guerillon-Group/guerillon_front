import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { BadgeCheck, MapPin } from 'lucide-react'

import { FavoriteButton } from '@/components/favorite-button'
import { ListingRail } from '@/components/home/listing-rail'
import { ListingGallery } from '@/components/listing-gallery'
import { MapCanvas } from '@/components/map/map-canvas'
import { AmenityList } from '@/components/property/amenity-list'
import { ClampedText, outlineClass } from '@/components/property/clamped-text'
import { DetailTabs } from '@/components/property/detail-tabs'
import { FactTable } from '@/components/property/fact-table'
import { HostCard } from '@/components/property/host-card'
import { Reviews } from '@/components/property/reviews'
import { StayCalendar } from '@/components/property/stay-calendar'
import { StayProvider } from '@/components/property/stay-context'
import { PropertyReservationWidget } from '@/components/property-reservation-widget'
import { ShareModal } from '@/components/share-modal'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { money, plural } from '@/lib/dashboard'
import { apiPropertyToListing, getListingAsync, priceParts, type Listing } from '@/lib/properties'
import { propertyService } from '@/services/property.service'

export const dynamic = 'force-dynamic'
export const dynamicParams = true

export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const listing = await getListingAsync(slug)
  if (!listing) return { title: 'Bien introuvable — MBIYO Real Estate' }
  return {
    title: `${listing.title} — ${listing.city} | MBIYO Real Estate`,
    description: listing.description.slice(0, 155),
  }
}

async function loadSimilar(listing: Listing): Promise<Listing[]> {
  try {
    const res = await propertyService.getProperties({ city: listing.city, per_page: 9 })
    return (res.data?.data ?? [])
      .map(apiPropertyToListing)
      .filter((item) => item.slug !== listing.slug && item.id !== listing.id)
      .slice(0, 8)
  } catch {
    return []
  }
}

const headingClass = 'font-display text-2xl font-semibold tracking-tight text-foreground md:text-[28px]'

export default async function ListingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const listing = await getListingAsync(slug)
  if (!listing) notFound()

  const similar = await loadSimilar(listing)
  const rental = listing.status === 'À louer'
  const action = rental ? 'Réserver' : 'Faire une offre'
  const amenities = [...new Set([...listing.features, ...listing.amenities])]
  const located = listing.lat !== undefined && listing.lng !== undefined
  const price = priceParts(listing)
  const night = rental ? listing.pricing?.night : 0
  const summary = [
    listing.type,
    listing.surface > 0 && `${listing.surface.toLocaleString('fr-FR')} m²`,
    listing.beds > 0 && plural(listing.beds, 'chambre'),
    listing.baths > 0 && plural(listing.baths, 'salle de bain', 'salles de bain'),
  ]
    .filter(Boolean)
    .join(', ')

  const tabs = [
    { id: 'apercu', label: 'Aperçu' },
    ...(amenities.length > 0 ? [{ id: 'equipements', label: 'Équipements' }] : []),
    { id: 'emplacement', label: 'Emplacement' },
    ...(rental ? [{ id: 'calendrier', label: 'Calendrier' }] : []),
    { id: 'avis', label: 'Avis' },
    { id: 'informations', label: 'Informations' },
  ]

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="w-full pb-16 lg:pb-0">
        <div className="mx-auto w-full max-w-[1280px] px-4 pt-6 md:px-6 md:pt-10">
          <div className="flex items-start justify-between gap-6">
            <div className="min-w-0">
              <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-balance md:text-[34px]">
                {listing.title}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-base text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  {listing.district}, {listing.city}
                </span>
                {listing.verified && (
                  <span className="flex items-center gap-1.5 font-medium text-primary">
                    <BadgeCheck className="size-[18px] shrink-0 text-accent" aria-hidden="true" />
                    Titre vérifié
                  </span>
                )}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <FavoriteButton slug={listing.slug} className="size-11 border border-border shadow-none" />
              <ShareModal listing={listing} />
            </div>
          </div>

          <DetailTabs tabs={tabs} action={action} />

          <section id="apercu" aria-label="Photos" className="scroll-mt-40 sm:pt-6">
            <ListingGallery images={listing.gallery} title={listing.title}>
              <HostCard
                listing={listing}
                className="mt-4 w-full border border-border sm:absolute sm:bottom-5 sm:left-5 sm:mt-0 sm:w-auto sm:max-w-[330px] sm:min-w-[280px] sm:border-0"
              />
            </ListingGallery>
          </section>

          <StayProvider listing={listing}>
            <div className="mt-10 grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-x-[104px]">
              <div className="flex min-w-0 flex-col gap-12">
                <section>
                  <h2 className={headingClass}>Description</h2>
                  <p className="mt-4 text-base font-medium text-foreground">{summary}</p>
                  <ClampedText
                    text={listing.description}
                    clampClass="line-clamp-4"
                    className="mt-2 max-w-[70ch] text-base leading-relaxed text-muted-foreground"
                    buttonClass={`mt-4 ${outlineClass}`}
                  />
                </section>

                {amenities.length > 0 && (
                  <section id="equipements" className="scroll-mt-40">
                    <h2 className={headingClass}>Équipements</h2>
                    <AmenityList items={amenities} />
                  </section>
                )}

                <section id="emplacement" className="scroll-mt-40">
                  <h2 className={headingClass}>Emplacement</h2>
                  <p className="mt-2 text-base text-muted-foreground">
                    {located
                      ? `${listing.district}, ${listing.city}. L’adresse exacte est transmise après validation de la visite.`
                      : `${listing.district}, ${listing.city}. L’annonceur n’a pas encore placé ce bien sur la carte.`}
                  </p>
                  {located && (
                    <div className="relative isolate mt-5 h-[320px] overflow-hidden rounded-2xl border border-border md:h-[420px]">
                      <MapCanvas
                        listings={[listing]}
                        activeSlug={listing.slug}
                        center={[listing.lat!, listing.lng!]}
                        zoom={14}
                        className="size-full"
                      />
                    </div>
                  )}
                </section>

                {rental && (
                  <section id="calendrier" className="scroll-mt-40">
                    <h2 className={headingClass}>Calendrier</h2>
                    <StayCalendar listing={listing} />
                  </section>
                )}
              </div>

              <PropertyReservationWidget listing={listing} />
            </div>
          </StayProvider>

          <section id="avis" className="mt-16 scroll-mt-40">
            <h2 className={headingClass}>Avis</h2>
            <Reviews listing={listing} />
          </section>

          <section id="informations" className="mt-16 scroll-mt-40">
            <h2 className={headingClass}>Informations</h2>
            <FactTable listing={listing} />
          </section>
        </div>

        {similar.length > 0 && <ListingRail plain title={`D’autres biens à ${listing.city}`} items={similar} />}
      </main>

      {/* Mobile : prix et action toujours à portée, au-dessus de la barre de navigation */}
      <div className="fixed inset-x-0 bottom-16 z-40 flex items-center justify-between gap-4 border-t border-border bg-card px-4 py-3 md:bottom-0 lg:hidden">
        <p className="min-w-0 truncate text-base text-foreground">
          <span className="font-semibold">{night ? money(night) : price.main}</span>
          {night ? ' par nuit' : price.unit && ' par mois'}
        </p>
        <a
          href="#reserver"
          className="flex h-11 shrink-0 items-center rounded-xl bg-primary px-5 text-[15px] font-semibold text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {action}
        </a>
      </div>

      <SiteFooter />
    </div>
  )
}
