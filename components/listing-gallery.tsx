'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, Grid2x2 } from 'lucide-react'

import { ListingPhoto } from '@/components/listing-photo'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

/** Disposition de la mosaïque (grille 4 × 2) selon le nombre de photos montrées. */
const layouts: Record<number, string[]> = {
  1: ['col-span-4 row-span-2'],
  2: ['col-span-2 row-span-2', 'col-span-2 row-span-2'],
  3: ['col-span-2 row-span-2', 'col-span-2', 'col-span-2'],
  4: ['col-span-2 row-span-2', 'col-span-2', '', ''],
  5: ['col-span-2 row-span-2', '', '', '', ''],
}

export function ListingGallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const total = images.length
  const shown = images.slice(0, 5)

  const go = (direction: 1 | -1) => setIndex((i) => (i + direction + total) % total)
  const show = (i: number) => {
    setIndex(i)
    setOpen(true)
  }

  return (
    <div className="relative">
      {/* Mobile : photos à faire glisser */}
      <ul className="hide-scrollbar -mx-4 flex snap-x snap-mandatory overflow-x-auto sm:hidden">
        {images.map((src, i) => (
          <li key={src + i} className="relative aspect-[4/3] w-full shrink-0 snap-center">
            <button type="button" onClick={() => show(i)} className="absolute inset-0 overflow-hidden">
              <ListingPhoto src={src} alt={`${title}, photo ${i + 1} sur ${total}`} sizes="100vw" preload={i === 0} />
            </button>
            <span className="absolute right-3 bottom-3 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
              {i + 1} / {total}
            </span>
          </li>
        ))}
      </ul>

      {/* Grand écran : mosaïque */}
      <div className="hidden h-[420px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-[20px] sm:grid lg:h-[480px]">
        {shown.map((src, i) => (
          <button
            key={src + i}
            type="button"
            onClick={() => show(i)}
            className={cn(
              'group relative overflow-hidden bg-secondary focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
              layouts[shown.length]?.[i],
            )}
          >
            <ListingPhoto
              src={src}
              alt={`${title}, photo ${i + 1} sur ${total}`}
              sizes={i === 0 ? '60vw' : '30vw'}
              preload={i === 0}
              className="transition-[filter] duration-300 group-hover:brightness-90"
            />
          </button>
        ))}
      </div>

      {total > 1 && (
        <button
          type="button"
          onClick={() => show(0)}
          className="absolute right-5 bottom-5 hidden items-center gap-2 rounded-lg border border-foreground bg-white px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:flex"
        >
          <Grid2x2 className="size-4" aria-hidden="true" />
          Voir les {total} photos
        </button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-w-[calc(100%-1rem)] rounded-2xl p-4 sm:max-w-5xl"
          onKeyDown={(event) => {
            if (total < 2) return
            if (event.key === 'ArrowLeft') go(-1)
            if (event.key === 'ArrowRight') go(1)
          }}
        >
          <DialogTitle className="pr-10 leading-snug">
            {title} <span className="font-normal text-muted-foreground tabular-nums">({index + 1} / {total})</span>
          </DialogTitle>
          <div className="relative h-[70dvh] overflow-hidden rounded-xl bg-secondary">
            <ListingPhoto
              src={images[index]}
              alt={`${title}, photo ${index + 1} sur ${total}`}
              sizes="100vw"
              className="object-contain"
            />
            {total > 1 && (
              <>
                <GalleryArrow side="left" onClick={() => go(-1)} />
                <GalleryArrow side="right" onClick={() => go(1)} />
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function GalleryArrow({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? 'Photo précédente' : 'Photo suivante'}
      className={cn(
        'absolute top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-foreground shadow-md transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        side === 'left' ? 'left-3' : 'right-3',
      )}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  )
}
