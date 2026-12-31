import type { Metadata } from 'next'
import { Suspense } from 'react'

import { ProtectedRoute } from '@/components/auth/protected-route'
import { MessagingCenter } from '@/components/messages/messaging-center'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Messages — MBIYO Real Estate',
  description: 'Vos échanges avec les propriétaires, les agents et les voyageurs.',
}

export default function MessagesPage() {
  return (
    <ProtectedRoute title="Connectez-vous pour écrire" description="Vos messages sont liés à votre compte.">
      <div className="flex h-[calc(100dvh-4rem)] flex-col bg-background text-foreground md:h-dvh">
        <SiteHeader />
        <main className="flex min-h-0 flex-1 flex-col">
          <Suspense>
            <MessagingCenter />
          </Suspense>
        </main>
      </div>
    </ProtectedRoute>
  )
}
