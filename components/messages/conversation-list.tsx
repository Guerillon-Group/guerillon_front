'use client'

import { useState } from 'react'
import { Search } from 'lucide-react'

import { formatRecent } from '@/lib/messages'
import type { Listing } from '@/lib/properties'
import { cn } from '@/lib/utils'
import { ListingThumb } from './listing-thumb'

export type ConversationRow = {
  id: string
  name: string
  listing?: Listing | null
  preview: string
  at: string
  unread: number
}

const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr-FR')

export function ConversationList({
  rows,
  activeId,
  onOpen,
}: {
  rows: ConversationRow[]
  activeId?: string
  onOpen: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const shown = rows.filter((row) => {
    const text = normalize(`${row.name} ${row.listing?.title ?? ''} ${row.listing?.city ?? ''}`)
    // La conversation ouverte reste visible : la lire ne doit pas la faire disparaître.
    return (!unreadOnly || row.unread > 0 || row.id === activeId) && words.every((word) => text.includes(word))
  })

  return (
    <>
      <div className="flex gap-2 px-4 pb-3 md:px-5">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            aria-label="Chercher une conversation"
            placeholder="Nom ou bien"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 w-full rounded-xl border border-input bg-card pr-3 pl-10 text-[15px] outline-none placeholder:text-muted-foreground focus:border-primary focus-visible:ring-3 focus-visible:ring-ring/20"
          />
        </div>
        <button
          type="button"
          aria-pressed={unreadOnly}
          onClick={() => setUnreadOnly(!unreadOnly)}
          className={cn(
            'h-11 shrink-0 cursor-pointer rounded-xl border px-3.5 text-[15px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
            unreadOnly ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card text-primary hover:bg-secondary',
          )}
        >
          Non lus
        </button>
      </div>

      {shown.length === 0 ? (
        <p className="px-5 py-6 text-[15px] text-muted-foreground">
          {words.length > 0 ? 'Aucune conversation ne correspond.' : 'Tous vos messages sont lus.'}
        </p>
      ) : (
        <ul className="relative min-h-0 flex-1 overflow-y-auto pb-4">
          {shown.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => onOpen(row.id)}
                aria-current={row.id === activeId ? 'true' : undefined}
                className={cn(
                  'grid w-full cursor-pointer grid-cols-[3.5rem_minmax(0,1fr)] gap-3.5 px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset md:px-5',
                  row.id === activeId ? 'bg-secondary' : 'hover:bg-secondary/50',
                )}
              >
                <ListingThumb listing={row.listing} className="size-14" />
                <span className="min-w-0">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={cn('truncate text-base text-foreground', row.unread ? 'font-bold' : 'font-semibold')}>{row.name}</span>
                    <span className="shrink-0 text-[13px] text-muted-foreground">{formatRecent(row.at)}</span>
                  </span>
                  {row.listing && <span className="block truncate text-sm text-primary">{row.listing.title}</span>}
                  <span className="flex items-center justify-between gap-3">
                    <span className={cn('truncate text-sm', row.unread ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{row.preview}</span>
                    {row.unread > 0 && (
                      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-accent-foreground tabular-nums">
                        {row.unread}
                        <span className="sr-only"> non lus</span>
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
