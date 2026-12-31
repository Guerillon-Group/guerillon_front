import type { Metadata } from 'next'

import { ProtectedRoute } from '@/components/auth/protected-route'
import { BookingDetail } from '@/components/reservation/booking-detail'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = { title: 'Ma réservation — MBIYO Real Estate' }

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <ProtectedRoute title="Connectez-vous pour voir cette réservation">
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        <div className="print:hidden">
          <SiteHeader />
        </div>
        <main className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-6 md:px-6 md:pt-10">
          <BookingDetail id={id} />
        </main>
        <div className="print:hidden">
          <SiteFooter />
        </div>
      </div>
    </ProtectedRoute>
  )
}
