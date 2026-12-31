'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowLeft, Paperclip, SendHorizontal } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { dayKey, formatDayTitle, formatTime } from '@/lib/messages'
import type { Listing } from '@/lib/properties'
import { cn } from '@/lib/utils'
import type { Outgoing } from '@/stores/useMessageStore'
import type { MessageData } from '@/types/message.types'
import { ListingThumb } from './listing-thumb'

type Entry = {
  key: string
  mine: boolean
  body: string
  at: string
  readAt?: string | null
  attachment?: string | null
  outgoing?: Outgoing
}

/** Deux messages du même auteur à moins de cinq minutes forment un seul groupe. */
const sameGroup = (a: Entry | undefined, b: Entry | undefined) =>
  Boolean(a && b && a.mine === b.mine && dayKey(a.at) === dayKey(b.at) && Math.abs(Date.parse(b.at) - Date.parse(a.at)) < 3e5)

const safeUrl = (value?: string | null) => (value && /^https?:\/\//i.test(value) ? value : undefined)

export function Thread({
  name,
  listing,
  userId,
  messages,
  outgoing,
  starters,
  draft,
  onDraft,
  onSend,
  onRetry,
  onBack,
  sending,
  error,
  closed,
}: {
  name: string
  listing?: Listing | null
  userId: string
  messages: MessageData[]
  outgoing: Outgoing[]
  /** Premières phrases proposées quand rien n'a encore été écrit. */
  starters: string[]
  draft: string
  onDraft: (text: string) => void
  onSend: () => void
  onRetry: (item: Outgoing) => void
  onBack: () => void
  sending: boolean
  error: string | null
  closed: boolean
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const atBottom = useRef(true)
  const [behind, setBehind] = useState(false)

  const entries: Entry[] = [
    ...messages.map((item) => ({
      key: item.id,
      mine: item.sender_id === userId,
      body: item.body,
      at: item.created_at,
      readAt: item.read_at,
      attachment: safeUrl(item.attachment_url),
    })),
    ...outgoing.map((item) => ({ key: item.key, mine: true, body: item.body, at: item.at, outgoing: item })),
  ]
  const last = entries.at(-1)
  const lastSent = entries.findLast((entry) => entry.mine && !entry.outgoing)

  const toBottom = () => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight
    setBehind(false)
  }

  // On suit la conversation, sauf si la personne est remontée lire d'anciens messages.
  useLayoutEffect(() => {
    if (atBottom.current || last?.mine) toBottom()
    else setBehind(true)
  }, [entries.length, last?.mine])

  return (
    <>
      <header className="flex items-center gap-3 border-b border-border bg-card px-3 py-2.5 md:px-6">
        <button
          type="button"
          aria-label="Retour aux conversations"
          onClick={onBack}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/30 md:hidden"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>
        <ListingThumb listing={listing} className="size-11 xl:hidden" />
        <div className="min-w-0">
          <h2 className="truncate text-lg leading-tight font-semibold text-foreground">{name}</h2>
          {listing && (
            <Link
              href={`/biens/${listing.slug}`}
              className="block truncate rounded-sm text-sm text-muted-foreground outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/30"
            >
              {listing.title}
            </Link>
          )}
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <div
          ref={scroller}
          role="log"
          aria-label={`Messages avec ${name}`}
          tabIndex={0}
          onScroll={(event) => {
            const box = event.currentTarget
            atBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80
            if (atBottom.current) setBehind(false)
          }}
          className="relative h-full overflow-y-auto px-4 py-6 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-inset md:px-6"
        >
          <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-end">
            {entries.length === 0 && (
              <div className="my-auto py-8">
                <p className="font-display text-2xl font-semibold tracking-tight text-foreground">Écrivez à {name}</p>
                <p className="mt-2 max-w-[48ch] text-base text-muted-foreground">
                  {starters.length > 0 ? 'Commencez par une question, vous pourrez la modifier avant l’envoi.' : 'La conversation commence avec votre premier message.'}
                </p>
                <ul className="mt-5 flex flex-col items-start gap-2">
                  {starters.map((text) => (
                    <li key={text}>
                      <button
                        type="button"
                        onClick={() => {
                          onDraft(text)
                          field.current?.focus()
                        }}
                        className="min-h-11 cursor-pointer rounded-xl border border-input bg-card px-4 py-2 text-left text-[15px] font-medium text-primary outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/30"
                      >
                        {text}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {entries.map((entry, i) => {
              const newDay = i === 0 || dayKey(entries[i - 1].at) !== dayKey(entry.at)
              const joined = sameGroup(entries[i - 1], entry)
              const endsGroup = !sameGroup(entry, entries[i + 1])
              const failed = entry.outgoing?.failed
              return (
                <div key={entry.key} className="contents">
                  {newDay && (
                    <p className="my-5 text-center text-sm font-medium text-muted-foreground first-letter:uppercase">{formatDayTitle(entry.at)}</p>
                  )}
                  <div className={cn('flex max-w-[85%] flex-col sm:max-w-[72%]', entry.mine ? 'items-end self-end' : 'items-start self-start', joined ? 'mt-1' : 'mt-4')}>
                    <div
                      className={cn(
                        'max-w-full rounded-2xl px-4 py-2.5 text-base leading-relaxed break-words whitespace-pre-wrap',
                        entry.mine ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground shadow-[0_1px_6px_rgba(22,56,30,0.1)]',
                        endsGroup && (entry.mine ? 'rounded-br-sm' : 'rounded-bl-sm'),
                        entry.outgoing && 'opacity-70',
                      )}
                    >
                      <span className="sr-only">{entry.mine ? 'Vous : ' : `${name} : `}</span>
                      {entry.body}
                      {entry.attachment && (
                        <a href={entry.attachment} target="_blank" rel="noopener noreferrer" className="mt-1.5 flex items-center gap-1.5 font-semibold underline underline-offset-4">
                          <Paperclip className="size-4" aria-hidden="true" />
                          Ouvrir la pièce jointe
                        </a>
                      )}
                    </div>
                    {failed ? (
                      <p role="alert" className="mt-1 text-sm text-destructive">
                        Non envoyé.{' '}
                        <button
                          type="button"
                          onClick={() => onRetry(entry.outgoing!)}
                          className="min-h-9 cursor-pointer rounded-sm font-semibold underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                        >
                          Réessayer
                        </button>
                      </p>
                    ) : (
                      endsGroup && (
                        <p className="mt-1 text-[13px] text-muted-foreground">
                          {entry.outgoing ? 'Envoi…' : formatTime(entry.at)}
                          {entry === lastSent && entry.readAt && ', lu'}
                        </p>
                      )
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        {behind && (
          <Button type="button" onClick={toBottom} className="absolute bottom-4 left-1/2 h-11 -translate-x-1/2 gap-2 rounded-xl px-4 text-[15px] font-semibold shadow-lg">
            <ArrowDown className="size-4" aria-hidden="true" />
            Nouveaux messages
          </Button>
        )}
      </div>

      {closed ? (
        <p className="border-t border-border bg-card px-6 py-5 text-center text-[15px] text-muted-foreground">Cette conversation est fermée.</p>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onSend()
          }}
          className="border-t border-border bg-card px-3 py-3 md:px-6"
        >
          <div className="mx-auto max-w-3xl">
            {error && (
              <p role="alert" className="mb-2 text-[15px] text-destructive">
                {error}
              </p>
            )}
            <div className="flex items-end gap-2">
              <textarea
                ref={field}
                rows={1}
                aria-label={`Votre message à ${name}`}
                placeholder="Votre message"
                value={draft}
                onChange={(event) => onDraft(event.target.value)}
                onKeyDown={(event) => {
                  // Au clavier, Entrée envoie ; sur un écran tactile, elle va à la ligne.
                  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
                  if (window.matchMedia('(pointer: coarse)').matches) return
                  event.preventDefault()
                  onSend()
                }}
                className="field-sizing-content max-h-40 min-h-12 flex-1 resize-none rounded-2xl border border-input bg-background px-4 py-[11px] text-base outline-none placeholder:text-muted-foreground focus:border-primary focus-visible:ring-3 focus-visible:ring-ring/20"
              />
              <Button type="submit" aria-label="Envoyer" disabled={sending || !draft.trim()} className="size-12 shrink-0 rounded-2xl p-0">
                <SendHorizontal className="size-5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </form>
      )}
    </>
  )
}
