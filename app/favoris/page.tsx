import type { Metadata } from 'next'

import { FavoritesView } from '@/components/favorites-view'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Mes favoris — MBIYO Real Estate',
  description: 'Les biens que vous avez mis de côté.',
}

export default function FavoritesPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-8 md:px-6 md:pt-12">
        <FavoritesView />
      </main>
      <SiteFooter />
    </div>
  )
}
