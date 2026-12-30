import { useEffect } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { Filters } from '@/lib/filters'

export type SavedSearch = { id: string; name: string; query: string; filters: Filters }

interface SavedState {
  /** Slugs des biens favoris, du plus ancien au plus récent. */
  favorites: string[]
  searches: SavedSearch[]
  toggleFavorite: (slug: string) => void
  addSearch: (search: SavedSearch) => void
  removeSearch: (id: string) => void
}

/**
 * Favoris et recherches, conservés dans ce navigateur. L'API n'a pas de route pour
 * les favoris, et sa liste de recherches n'est pas filtrée par utilisateur.
 */
export const useSavedStore = create<SavedState>()(
  persist(
    (set) => ({
      favorites: [],
      searches: [],
      toggleFavorite: (slug) =>
        set((state) => ({
          favorites: state.favorites.includes(slug)
            ? state.favorites.filter((item) => item !== slug)
            : [...state.favorites, slug],
        })),
      addSearch: (search) =>
        set((state) => ({ searches: [...state.searches.filter((item) => item.id !== search.id), search] })),
      removeSearch: (id) => set((state) => ({ searches: state.searches.filter((item) => item.id !== id) })),
    }),
    { name: 'mbiyo_saved', skipHydration: true },
  ),
)

/** Relit le stockage après le montage, pour garder un premier rendu identique au serveur. */
export function useSavedHydration() {
  useEffect(() => {
    if (!useSavedStore.persist.hasHydrated()) void useSavedStore.persist.rehydrate()
  }, [])
}

export function searchId(query: string, filters: Filters) {
  return JSON.stringify([query, filters])
}
