import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BookingFlow } from '@/components/reservation/booking-flow'
import { PurchaseFlow } from '@/components/reservation/purchase-flow'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getListingAsync } from '@/lib/properties'
import { readStayQuery } from '@/lib/stay'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const listing = await getListingAsync(slug)

  return {
    title: listing
      ? `${listing.status === 'À vendre' ? 'Acheter' : 'Réserver'} ${listing.title} — MBIYO Real Estate`
      : 'Réservation — MBIYO Real Estate',
  }
}

/** Page dédiée : elle conserve l'état du parcours tant que l'utilisateur y reste. */
export default async function ReservationPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const listing = await getListingAsync(slug)

  if (!listing) notFound()

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="flex-1">
        {listing.status === 'À vendre' ? (
          <PurchaseFlow listing={listing} />
        ) : (
          <BookingFlow listing={listing} initial={readStayQuery(query)} />
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
