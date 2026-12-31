import type { Metadata } from 'next'
import Link from 'next/link'
import { CalendarDays, ChevronRight, Home, KeyRound, Search, User, type LucideIcon } from 'lucide-react'

import { HelpLayout } from '@/components/help/help-layout'
import { HelpSearch, helpRowClass } from '@/components/help/help-search'
import { helpTopics } from '@/lib/help'

export const metadata: Metadata = {
  title: 'Aide — MBIYO Real Estate',
  description: 'Réserver, acheter, publier : les réponses aux questions courantes.',
}

const icons: Record<string, LucideIcon> = {
  rechercher: Search,
  reserver: CalendarDays,
  acheter: KeyRound,
  publier: Home,
  compte: User,
}

export default function HelpPage() {
  return (
    <HelpLayout>
      <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight md:text-[40px]">
        Comment pouvons-nous vous aider ?
      </h1>
      <HelpSearch>
        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold tracking-tight">Par sujet</h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {helpTopics.map((topic) => {
              const Icon = icons[topic.slug] ?? Search
              return (
                <li key={topic.slug}>
                  <Link href={`/aide/${topic.slug}`} className={helpRowClass}>
                    <Icon className="size-6 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-foreground">{topic.title}</span>
                      <span className="block text-[15px] text-muted-foreground">{topic.summary}</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      </HelpSearch>
    </HelpLayout>
  )
}
