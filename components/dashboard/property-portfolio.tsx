'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { BadgeCheck, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { money, placeName, propertyStatus } from '@/lib/dashboard'
import { resolveImageUrl } from '@/lib/utils'
import { propertyService } from '@/services/property.service'
import type { Property } from '@/types/property.types'
import { LoadError, Skeleton, StatusText, panelClass, primaryClass, quietClass } from './dashboard-ui'
import { EditPropertyModal } from './edit-property-modal'

// Sans statut précisé, l'API ne renvoie que les biens en ligne : les autres se demandent un par un.
const statuses = [undefined, 'pending', 'suspended', 'rented', 'sold'] as const

async function loadOwned(userId: string): Promise<Property[]> {
  const results = await Promise.all(
    statuses.map((status) => propertyService.getProperties({ my_properties: true, per_page: 100, status })),
  )
  const owned = results
    .flatMap((res) => res.data?.data ?? [])
    .filter((item) => [item.owner_id, item.agent_id, item.created_by].includes(userId))
  return [...new Map(owned.map((item) => [item.id, item])).values()]
}

async function loadFavorites(slugs: string[]): Promise<Property[]> {
  const results = await Promise.allSettled(slugs.map((slug) => propertyService.getProperty(slug)))
  // Un favori retiré du site est ignoré ; si rien ne répond, c'est une panne.
  if (slugs.length > 0 && results.every((r) => r.status === 'rejected' && r.reason?.response?.status !== 404)) {
    throw new Error('Favoris indisponibles')
  }
  return results.flatMap((r) => (r.status === 'fulfilled' && r.value.data ? [r.value.data] : []))
}

export function PropertyPortfolio({
  userId,
  buyer,
  canEdit,
  favorites,
  onChanged,
}: {
  userId?: string
  buyer: boolean
  canEdit: boolean
  favorites: string[]
  onChanged: () => void
}) {
  const [items, setItems] = useState<Property[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [editing, setEditing] = useState<Property | null>(null)
  const lastLoad = useRef(0)

  const load = async () => {
    if (!userId) return
    const current = ++lastLoad.current
    setFailed(false)
    try {
      const next = await (buyer ? loadFavorites(favorites) : loadOwned(userId))
      if (current === lastLoad.current) setItems(next)
    } catch {
      if (current === lastLoad.current) setFailed(true)
    }
  }

  useEffect(() => {
    setItems(null)
    void load()
    // `load` ne dépend que de ces valeurs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, buyer, favorites])

  return (
    <section className={panelClass}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-primary">{buyer ? 'Favoris' : 'Mes biens'}</h2>
          {buyer && <p className="mt-1 text-[15px] text-muted-foreground">Conservés sur cet appareil.</p>}
        </div>
        {!buyer && (
          <Button nativeButton={false} render={<Link href="/publier" />} className={primaryClass}>
            <Plus className="size-4" aria-hidden="true" />
            Publier un bien
          </Button>
        )}
      </div>

      <div className="mt-5" aria-busy={!items && !failed}>
        {failed ? (
          <LoadError message="La liste n’a pas pu être chargée." onRetry={load} />
        ) : !items ? (
          <div className="flex flex-col gap-4">
            <span className="sr-only" role="status">
              Chargement des biens
            </span>
            {[0, 1, 2].map((n) => (
              <Skeleton key={n} className="h-24" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-secondary px-6 py-10 text-center">
            <p className="text-lg font-semibold text-primary">{buyer ? 'Aucun favori pour l’instant' : 'Vous n’avez pas encore de bien'}</p>
            <p className="mx-auto mt-1.5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              {buyer
                ? 'Touchez le cœur sur une annonce pour la retrouver ici.'
                : 'Publiez une annonce : elle apparaîtra ici et vous pourrez la modifier à tout moment.'}
            </p>
            {buyer && (
              <Button nativeButton={false} render={<Link href="/carte" />} className={`mt-5 ${primaryClass}`}>
                Explorer la carte
              </Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((item) => {
              const cover = item.images?.find((image) => image.is_cover)?.url || item.images?.[0]?.url
              const place = [placeName(item.neighborhood || item.district), placeName(item.city)].filter(Boolean).join(', ')
              const status = propertyStatus[item.status]
              const online = status?.value === 'published'
              return (
                <li
                  key={item.id}
                  className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-4 gap-y-3 py-5 sm:grid-cols-[136px_minmax(0,1fr)_auto] sm:items-center sm:gap-x-6"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-secondary">
                    <Image src={resolveImageUrl(cover)} alt="" fill sizes="136px" className="object-cover" />
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[17px] font-semibold text-foreground">
                      <span className="truncate">{item.title || 'Annonce sans titre'}</span>
                      {(item.verified || item.is_verified) && (
                        <BadgeCheck className="size-[18px] shrink-0 text-accent" aria-label="Vérifié" />
                      )}
                    </p>
                    {place && <p className="truncate text-sm text-muted-foreground">{place}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
                      <span className="text-[15px] font-semibold tabular-nums text-primary">
                        {money(item.price)}
                        {(item.transaction_type === 'rent' || item.transaction_type === 'Louer') && (
                          <span className="font-normal text-muted-foreground"> par mois</span>
                        )}
                      </span>
                      {!buyer && status && <StatusText tone={status.tone}>{status.label}</StatusText>}
                    </div>
                  </div>
                  <div className="col-span-2 flex gap-2 sm:col-span-1 print:hidden">
                    {canEdit && (
                      <Button
                        type="button"
                        variant="outline"
                        aria-label={`Modifier ${item.title}`}
                        className={`flex-1 sm:flex-none ${quietClass}`}
                        onClick={() => setEditing(item)}
                      >
                        Modifier
                      </Button>
                    )}
                    {(buyer || online) && (
                      <Button
                        nativeButton={false}
                        render={<Link href={`/biens/${item.slug || item.id}`} />}
                        variant="outline"
                        className={`flex-1 sm:flex-none ${quietClass}`}
                      >
                        Voir l’annonce
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {editing && (
        <EditPropertyModal
          key={editing.id}
          property={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            void load()
            onChanged()
          }}
        />
      )}
    </section>
  )
}
