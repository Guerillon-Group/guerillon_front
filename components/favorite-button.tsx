'use client'

import { Heart } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useSavedHydration, useSavedStore } from '@/stores/useSavedStore'

export function FavoriteButton({ slug, className }: { slug: string; className?: string }) {
  useSavedHydration()
  const saved = useSavedStore((state) => state.favorites.includes(slug))
  const toggleFavorite = useSavedStore((state) => state.toggleFavorite)

  return (
    <button
      type="button"
      onClick={() => toggleFavorite(slug)}
      aria-pressed={saved}
      aria-label={saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-foreground shadow-sm transition-transform duration-200 hover:scale-110 active:scale-90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        className,
      )}
    >
      <Heart className={cn('size-[18px]', saved && 'fill-accent text-accent')} aria-hidden="true" />
    </button>
  )
}
