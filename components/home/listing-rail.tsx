'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { ListingCard } from '@/components/listing-card'
import type { Listing } from '@/lib/properties'
import { cn } from '@/lib/utils'

/** Bandeau teinté avec une rangée de cartes à faire défiler. */
export function ListingRail({
  title,
  items,
  plain = false,
}: {
  title: string
  items: Listing[]
  /** Sans bandeau teinté. */
  plain?: boolean
}) {
  const scroller = useRef<HTMLUListElement>(null)
  const [edge, setEdge] = useState({ start: true, end: true })

  const sync = useCallback(() => {
    const el = scroller.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft >= max - 4 })
  }, [])

  useEffect(() => {
    sync()
    const el = scroller.current
    if (!el) return
    const observer = new ResizeObserver(sync)
    observer.observe(el)
    return () => observer.disconnect()
  }, [sync, items.length])

  const nudge = (direction: -1 | 1) => {
    const el = scroller.current
    el?.scrollBy({ left: direction * Math.max(el.clientWidth * 0.8, 280), behavior: 'smooth' })
  }

  return (
    <section className={plain ? 'mt-16 md:mt-24' : 'mt-16 bg-secondary py-14 md:mt-20 md:py-20'}>
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <div className="flex items-center justify-between gap-6">
          <h2 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-foreground md:text-[40px]">
            {title}
          </h2>
          {!(edge.start && edge.end) && (
            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              <RailButton label="Précédent" disabled={edge.start} onClick={() => nudge(-1)}>
                <ChevronLeft className="size-5" aria-hidden="true" />
              </RailButton>
              <RailButton label="Suivant" disabled={edge.end} onClick={() => nudge(1)}>
                <ChevronRight className="size-5" aria-hidden="true" />
              </RailButton>
            </div>
          )}
        </div>

        <ul
          ref={scroller}
          onScroll={sync}
          className="hide-scrollbar -mx-4 mt-8 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 md:-mx-6 md:scroll-px-6 md:px-6"
        >
          {items.map((listing) => (
            <li key={listing.slug} className="w-[78vw] max-w-[296px] shrink-0 snap-start sm:w-[296px]">
              <ListingCard listing={listing} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function RailButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex size-10 items-center justify-center rounded-full border border-foreground/70 text-foreground transition-colors duration-200',
        'hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:border-input disabled:opacity-40',
      )}
    >
      {children}
    </button>
  )
}
