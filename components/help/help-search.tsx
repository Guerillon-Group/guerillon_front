'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Search } from 'lucide-react'

import { helpTopics } from '@/lib/help'

const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr-FR')

const articles = helpTopics.flatMap((topic) =>
  topic.articles.map((article) => ({
    href: `/aide/${topic.slug}#${article.id}`,
    title: article.title,
    topic: topic.title,
    text: normalize([article.title, topic.title, ...article.body].join(' ')),
  })),
)

export const helpRowClass =
  'flex min-h-16 items-center gap-4 rounded-2xl border border-border bg-card px-5 py-3 outline-none transition-colors hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/30'

export function HelpSearch({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState('')
  const words = normalize(query).split(/\s+/).filter((word) => word.length > 1)
  const results = articles.filter((article) => words.every((word) => article.text.includes(word)))

  return (
    <>
      <div role="search" className="relative mt-6">
        <Search className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          aria-label="Chercher dans l’aide"
          placeholder="Annuler, paiement, mot de passe…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-14 w-full rounded-2xl border border-input bg-card pr-5 pl-13 text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus-visible:ring-3 focus-visible:ring-ring/20"
        />
      </div>

      {words.length === 0 ? (
        children
      ) : (
        <section aria-live="polite" className="mt-10">
          <h2 className="font-display text-xl font-semibold tracking-tight">
            {results.length === 0 ? 'Aucune réponse trouvée' : results.length === 1 ? 'Une réponse' : `${results.length} réponses`}
          </h2>
          {results.length === 0 && (
            <p className="mt-2 text-base text-muted-foreground">Essayez un autre mot, ou écrivez-nous plus bas.</p>
          )}
          <ul className="mt-4 grid gap-3">
            {results.map((article) => (
              <li key={article.href}>
                <Link href={article.href} className={helpRowClass}>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-foreground">{article.title}</span>
                    <span className="block text-[15px] text-muted-foreground">{article.topic}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
