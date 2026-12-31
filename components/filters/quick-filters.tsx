'use client'

import { useId } from 'react'
import { Minus, Plus } from 'lucide-react'

import { defaultFilters, filterChips, surfaceSteps, type Filters } from '@/lib/filters'
import type { Listing } from '@/lib/properties'

const MAX_ROOMS = 6
const MAX_AMENITIES = 8

/** Filtres courants, à côté des résultats. Le reste vit dans la fenêtre « Filtres ». */
export function QuickFilters({
  pool,
  value,
  onChange,
}: {
  pool: Listing[]
  value: Filters
  onChange: (next: Filters) => void
}) {
  const name = useId()
  // Seuls les équipements présents dans les annonces chargées, du plus au moins fréquent.
  const counts = new Map<string, number>()
  for (const listing of pool) {
    for (const item of new Set([...listing.features, ...listing.amenities])) counts.set(item, (counts.get(item) ?? 0) + 1)
  }
  const amenities = [...counts].sort((a, b) => b[1] - a[1]).slice(0, MAX_AMENITIES)
  const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

  return (
    <div className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card px-4">
      <div className="flex min-h-13 items-center justify-between">
        <h2 className="font-semibold text-foreground">Affiner</h2>
        {filterChips(value).length > 0 && (
          <button
            type="button"
            onClick={() => onChange(defaultFilters(value.transaction))}
            className="h-10 cursor-pointer rounded-lg px-1 text-[15px] font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
          >
            Effacer
          </button>
        )}
      </div>

      <div className="py-3">
        <Stepper label="Chambres" value={value.beds} onChange={(beds) => onChange({ ...value, beds })} />
        <Stepper label="Salles de bain" value={value.baths} onChange={(baths) => onChange({ ...value, baths })} />
      </div>

      <fieldset className="py-4">
        <legend className="float-left w-full pb-2 font-semibold text-foreground">Surface</legend>
        {surfaceSteps.map((step) => (
          <label key={step} className="flex min-h-10 w-full cursor-pointer items-center gap-3 text-[15px]">
            <input
              type="radio"
              name={name}
              checked={value.surfaceMin === step}
              onChange={() => onChange({ ...value, surfaceMin: step })}
              className="size-5 accent-primary"
            />
            {step === 0 ? 'Toutes' : `${step} m² et plus`}
          </label>
        ))}
      </fieldset>

      {amenities.length > 0 && (
        <fieldset className="py-4">
          <legend className="float-left w-full pb-2 font-semibold text-foreground">Équipements</legend>
          {amenities.map(([item, count]) => (
            <Check
              key={item}
              label={item}
              count={count}
              checked={value.amenities.includes(item)}
              onChange={() => onChange({ ...value, amenities: toggle(value.amenities, item) })}
            />
          ))}
        </fieldset>
      )}

      <div className="py-3">
        <Check
          label="Titre vérifié"
          checked={value.labels.includes('verifie')}
          onChange={() => onChange({ ...value, labels: toggle(value.labels, 'verifie') })}
        />
      </div>
    </div>
  )
}

function Check({ label, count, checked, onChange }: { label: string; count?: number; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex min-h-10 w-full cursor-pointer items-center gap-3 text-[15px]">
      <input type="checkbox" checked={checked} onChange={onChange} className="size-5 accent-primary" />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-sm text-muted-foreground tabular-nums">{count}</span>}
    </label>
  )
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const buttonClass =
    'flex size-9 cursor-pointer items-center justify-center rounded-full border border-input text-primary outline-none enabled:hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-default disabled:opacity-35'
  return (
    <div role="group" aria-label={label} className="flex min-h-12 items-center gap-2 text-[15px]">
      <span className="flex-1">{label}</span>
      <button type="button" aria-label="Moins" disabled={value === 0} onClick={() => onChange(value - 1)} className={buttonClass}>
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <output className="w-16 text-center text-sm font-medium tabular-nums">{value === 0 ? 'Toutes' : `${value} et +`}</output>
      <button type="button" aria-label="Plus" disabled={value >= MAX_ROOMS} onClick={() => onChange(value + 1)} className={buttonClass}>
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
