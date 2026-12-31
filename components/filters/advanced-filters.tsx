'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import {
  ArrowLeft,
  BadgeCheck,
  Building,
  Building2,
  Check,
  Home,
  Hotel,
  KeyRound,
  Landmark,
  MapPin,
  SlidersHorizontal,
  Sprout,
  Store,
  Tractor,
  TreePalm,
  Warehouse,
  X,
  type LucideIcon,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { criteria, type CriterionId } from '@/lib/filter-sentence'
import {
  activeFilterCount,
  applyFilters,
  budgetSteps,
  defaultFilters,
  filterOptions,
  formatBudget,
  labelCatalog,
  surfaceSteps,
  type Filters,
  type Transaction,
} from '@/lib/filters'
import type { Listing, PropertyType } from '@/lib/properties'
import { cn } from '@/lib/utils'

const typeIcons: Partial<Record<PropertyType, LucideIcon>> = {
  Appartement: Building2,
  Villa: TreePalm,
  Maison: Home,
  Studio: Building2,
  Terrain: Sprout,
  Ferme: Tractor,
  Bureau: Landmark,
  Hôtel: Hotel,
  Entrepôt: Warehouse,
  'Local commercial': Store,
  Immeuble: Building,
  Résidence: Building,
}

const transactionChoices: { value: Transaction; label: string; icon: LucideIcon }[] = [
  { value: 'À louer', label: 'Louer', icon: KeyRound },
  { value: 'À vendre', label: 'Acheter', icon: Home },
  { value: 'Tout', label: 'Les deux me vont', icon: Building2 },
]

const roomSteps = [0, 1, 2, 3, 4, 5, 6]

type PanelProps = {
  /** Annonces chargées, sur lesquelles portent les filtres. */
  pool: Listing[]
  /** Faux tant que les annonces ne sont pas chargées : aucun total n'est alors annoncé. */
  ready: boolean
}

export function AdvancedFilters({
  pool,
  ready,
  value,
  onChange,
  className,
}: PanelProps & {
  value: Filters
  onChange: (next: Filters) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const count = activeFilterCount(value)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className={cn(
          'relative flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-foreground transition-colors duration-200 hover:border-foreground/25',
          count > 0 && 'border-foreground/30 shadow-sm',
          className,
        )}
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" />
        Filtres
        {count > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground">
            {count}
          </span>
        )}
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[1200] bg-primary/40 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed inset-0 z-[1200] flex overflow-hidden bg-card outline-none transition-[opacity,transform] duration-200 data-ending-style:translate-y-3 data-ending-style:opacity-0 data-starting-style:translate-y-3 data-starting-style:opacity-0 motion-reduce:transition-none md:inset-auto md:top-1/2 md:left-1/2 md:h-[min(640px,88dvh)] md:w-[min(980px,calc(100vw-3rem))] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl md:shadow-[0_32px_96px_rgba(22,56,30,0.35)] md:data-ending-style:-translate-y-1/2 md:data-starting-style:-translate-y-1/2">
          <SearchSentence
            pool={pool}
            ready={ready}
            value={value}
            onApply={(next) => {
              onChange(next)
              setOpen(false)
            }}
          />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** La recherche est une phrase : chaque ligne est un critère, réglé dans le volet voisin. */
function SearchSentence({
  pool,
  ready,
  value,
  onApply,
}: PanelProps & { value: Filters; onApply: (next: Filters) => void }) {
  const [draft, setDraft] = useState<Filters>(value)
  const [activeId, setActiveId] = useState<CriterionId>('type')
  // Sur mobile, le réglage d'un critère prend la place de la phrase.
  const [editing, setEditing] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const linesRef = useRef<HTMLUListElement>(null)

  const patch = (next: Partial<Filters>) => setDraft((d) => ({ ...d, ...next }))
  const results = useMemo(() => applyFilters(pool, draft).length, [pool, draft])
  const active = criteria.find((c) => c.id === activeId) ?? criteria[0]
  const untouched = activeFilterCount(draft) === 0

  useEffect(() => {
    if (editing) headingRef.current?.focus()
  }, [editing])

  function backToSentence() {
    setEditing(false)
    // La phrase est masquée jusqu'au prochain affichage : le focus attend qu'elle revienne.
    requestAnimationFrame(() => linesRef.current?.querySelector<HTMLElement>('[aria-current]')?.focus())
  }

  return (
    <>
      <div
        className={cn(
          'w-full flex-col bg-primary text-primary-foreground md:flex md:w-[400px] md:shrink-0',
          editing ? 'hidden' : 'flex',
        )}
      >
        <div className="flex items-center justify-between px-6 pt-5 md:px-8 md:pt-8">
          <Dialog.Title className="font-display text-2xl font-semibold tracking-[-0.02em]">Je cherche</Dialog.Title>
          <Dialog.Close
            aria-label="Fermer les filtres"
            className="flex size-11 cursor-pointer items-center justify-center rounded-xl text-white/80 outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-accent md:hidden"
          >
            <X className="size-5" aria-hidden="true" />
          </Dialog.Close>
        </div>

        <ul ref={linesRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-3 md:px-5">
          {criteria.map((criterion) => {
            const isSet = criterion.isSet(draft)
            const current = criterion.id === activeId
            return (
              <li key={criterion.id}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(criterion.id)
                    setEditing(true)
                  }}
                  aria-current={current ? 'true' : undefined}
                  className={cn(
                    'min-h-12 w-full cursor-pointer rounded-xl px-3 py-2 text-left text-xl leading-7 outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-accent',
                    isSet ? 'font-semibold text-accent' : 'text-white/75',
                    current && 'md:bg-white/10',
                  )}
                >
                  <span
                    className={cn(
                      'underline decoration-1 underline-offset-[6px]',
                      isSet ? 'decoration-accent/50' : 'decoration-white/30 decoration-dotted',
                    )}
                  >
                    {criterion.phrase(draft)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="px-6 pt-3 pb-6 md:px-8 md:pb-8">
          <p role="status" className="min-h-5 text-sm text-white/80">
            {ready && results === 0 && 'Aucun bien ne correspond. Élargissez un critère.'}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Button
              onClick={() => onApply(draft)}
              className="h-12 flex-1 rounded-xl bg-accent px-5 text-base font-semibold text-accent-foreground hover:bg-accent/90"
            >
              {!ready ? 'Lancer la recherche' : results === 0 ? 'Chercher quand même' : `Voir ${results} bien${results > 1 ? 's' : ''}`}
            </Button>
            <Button
              variant="ghost"
              disabled={untouched}
              onClick={() => setDraft(defaultFilters('Tout'))}
              className="h-12 rounded-xl px-4 text-sm text-white hover:bg-white/10 hover:text-white"
            >
              Recommencer
            </Button>
          </div>
        </div>
      </div>

      <div className={cn('min-w-0 flex-1 flex-col md:flex', editing ? 'flex' : 'hidden')}>
        <div className="flex items-center gap-2 px-4 pt-5 md:px-8 md:pt-7">
          <button
            type="button"
            onClick={backToSentence}
            aria-label="Revenir à ma recherche"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring md:hidden"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="min-w-0 flex-1 font-display text-xl font-semibold tracking-[-0.02em] text-foreground outline-none md:text-2xl"
          >
            {active.title}
          </h3>
          {active.isSet(draft) && (
            <Button variant="ghost" onClick={() => patch(active.cleared)} className="h-11 rounded-xl px-3 text-sm text-primary">
              Effacer
            </Button>
          )}
          <Dialog.Close
            aria-label="Fermer les filtres"
            className="hidden size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring md:flex"
          >
            <X className="size-5" aria-hidden="true" />
          </Dialog.Close>
        </div>

        <div key={activeId} className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-8">
          <CriterionEditor id={activeId} pool={pool} ready={ready} draft={draft} patch={patch} />
        </div>

        <div className="border-t border-border p-4 md:hidden">
          <Button onClick={backToSentence} className="h-12 w-full rounded-xl text-base font-semibold">
            Valider
          </Button>
        </div>
      </div>
    </>
  )
}

function CriterionEditor({
  id,
  pool,
  ready,
  draft,
  patch,
}: PanelProps & { id: CriterionId; draft: Filters; patch: (next: Partial<Filters>) => void }) {
  const options = useMemo(() => filterOptions(pool), [pool])
  /** Nombre de biens si ce choix était fait, les autres critères restant tels quels. */
  const countWith = (next: Partial<Filters>) => (ready ? applyFilters(pool, { ...draft, ...next }).length : undefined)
  const toggled = <T extends string>(list: T[], item: T) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item]

  if (id === 'type') {
    return (
      <ChoiceGrid>
        {options.types.map((type) => (
          <Choice
            key={type}
            icon={typeIcons[type] ?? Building2}
            label={type}
            count={countWith({ types: [type] })}
            selected={draft.types.includes(type)}
            onClick={() => patch({ types: toggled(draft.types, type) })}
          />
        ))}
      </ChoiceGrid>
    )
  }

  if (id === 'transaction') {
    return (
      <ChoiceGrid single>
        {transactionChoices.map(({ value, label, icon }) => (
          <Choice
            key={value}
            icon={icon}
            label={label}
            // Un loyer et un prix de vente ne se comparent pas : changer de projet efface le budget.
            count={countWith({ transaction: value, priceMin: 0, priceMax: null })}
            selected={draft.transaction === value}
            onClick={() => draft.transaction !== value && patch({ transaction: value, priceMin: 0, priceMax: null })}
          />
        ))}
      </ChoiceGrid>
    )
  }

  if (id === 'lieu') {
    return (
      <ChoiceGrid>
        {options.cities.map((city) => (
          <Choice
            key={city}
            icon={MapPin}
            label={city}
            count={countWith({ cities: [city] })}
            selected={draft.cities.includes(city)}
            onClick={() => patch({ cities: toggled(draft.cities, city) })}
          />
        ))}
      </ChoiceGrid>
    )
  }

  if (id === 'budget') {
    const rent = draft.transaction === 'À louer'
    return (
      <>
        {draft.transaction === 'Tout' && (
          <p className="mb-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            Ce budget porte sur les biens à vendre. Pour fixer un loyer, choisissez d’abord « à louer ».
          </p>
        )}
        <ChoiceGrid>
          {budgetSteps[rent ? 'rent' : 'sale'].map((amount) => (
            <Choice
              key={amount}
              label={`Jusqu’à ${formatBudget(amount, rent)}`}
              count={countWith({ priceMin: 0, priceMax: amount })}
              selected={draft.priceMin === 0 && draft.priceMax === amount}
              onClick={() => patch({ priceMin: 0, priceMax: amount })}
            />
          ))}
        </ChoiceGrid>
        <fieldset className="mt-6">
          <legend className="text-sm font-semibold text-foreground">Ou votre propre fourchette</legend>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <BudgetField
              label="De"
              placeholder="0"
              value={draft.priceMin || null}
              rent={rent}
              onChange={(v) => patch({ priceMin: Math.min(v ?? 0, draft.priceMax ?? Infinity) })}
            />
            <BudgetField
              label="À"
              placeholder="Sans limite"
              value={draft.priceMax}
              rent={rent}
              onChange={(v) => patch({ priceMax: v && Math.max(v, draft.priceMin) })}
            />
          </div>
        </fieldset>
      </>
    )
  }

  if (id === 'taille') {
    return (
      <div className="flex flex-col gap-8">
        <MinimumScale label="Chambres" steps={roomSteps} value={draft.beds} onChange={(beds) => patch({ beds })} />
        <MinimumScale label="Salles de bain" steps={roomSteps} value={draft.baths} onChange={(baths) => patch({ baths })} />
        <MinimumScale
          label="Surface"
          unit="m²"
          steps={surfaceSteps}
          value={draft.surfaceMin}
          onChange={(surfaceMin) => patch({ surfaceMin })}
        />
      </div>
    )
  }

  if (id === 'equipements') {
    return (
      <ChoiceGrid>
        {options.amenities.map((name) => (
          <Choice
            key={name}
            label={name}
            count={countWith({ amenities: draft.amenities.includes(name) ? draft.amenities : [...draft.amenities, name] })}
            selected={draft.amenities.includes(name)}
            onClick={() => patch({ amenities: toggled(draft.amenities, name) })}
          />
        ))}
      </ChoiceGrid>
    )
  }

  return (
    <ChoiceGrid single>
      {labelCatalog.map((label) => (
        <Choice
          key={label.id}
          icon={BadgeCheck}
          label={label.title}
          hint={label.blurb}
          count={countWith({ labels: [label.id] })}
          selected={draft.labels.includes(label.id)}
          onClick={() => patch({ labels: toggled(draft.labels, label.id) })}
        />
      ))}
    </ChoiceGrid>
  )
}

function ChoiceGrid({ single = false, children }: { single?: boolean; children: React.ReactNode }) {
  return <div className={cn('grid gap-1', !single && 'sm:grid-cols-2 sm:gap-x-4')}>{children}</div>
}

function Choice({
  icon: Icon,
  label,
  hint,
  count,
  selected,
  onClick,
}: {
  icon?: LucideIcon
  label: string
  hint?: string
  count?: number
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
        selected ? 'bg-secondary' : 'hover:bg-secondary/60',
      )}
    >
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors',
          selected ? 'bg-primary text-accent' : Icon ? 'bg-secondary text-primary' : 'border border-input',
        )}
      >
        {selected ? (
          <Check className="size-[18px]" strokeWidth={2.5} aria-hidden="true" />
        ) : (
          Icon && <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block text-[15px] leading-5 text-foreground', selected ? 'font-semibold' : 'font-medium')}>
          {label}
        </span>
        {hint && <span className="mt-0.5 block text-[13px] leading-5 text-muted-foreground">{hint}</span>}
      </span>
      {count !== undefined && (
        <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
          {count}
          <span className="sr-only"> bien{count > 1 ? 's' : ''}</span>
        </span>
      )}
    </button>
  )
}

/** Un minimum se lit comme une portée : tout ce qui est à droite du choix est accepté. */
function MinimumScale({
  label,
  unit,
  steps,
  value,
  onChange,
}: {
  label: string
  unit?: string
  steps: readonly number[]
  value: number
  onChange: (value: number) => void
}) {
  const suffix = unit ? ` ${unit}` : ''
  return (
    <div role="group" aria-label={`${label}, au minimum`}>
      <p className="flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-semibold text-foreground">{label}</span>
        <span className="text-sm text-muted-foreground">{value === 0 ? 'Indifférent' : `${value}${suffix} ou plus`}</span>
      </p>
      <div className="mt-3 flex overflow-hidden rounded-xl bg-secondary">
        {steps.map((step) => {
          const chosen = step === value
          const accepted = value > 0 && step > value
          return (
            <button
              key={step}
              type="button"
              aria-pressed={chosen}
              aria-label={step === 0 ? 'Indifférent' : `${step}${suffix} ou plus`}
              onClick={() => onChange(step)}
              className={cn(
                'h-12 min-w-0 flex-1 cursor-pointer text-[15px] font-medium tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                chosen
                  ? 'bg-primary text-primary-foreground'
                  : accepted
                    ? 'bg-primary/15 text-primary'
                    : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {step === 0 ? <span className="text-[13px]">Toutes</span> : step}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function BudgetField({
  label,
  placeholder,
  value,
  rent,
  onChange,
}: {
  label: string
  placeholder: string
  value: number | null
  rent: boolean
  onChange: (v: number | null) => void
}) {
  // La saisie n'est prise en compte qu'une fois terminée, pour ne pas corriger chaque chiffre tapé.
  const [text, setText] = useState<string | null>(null)
  const commit = () => {
    if (text === null) return
    onChange(Math.max(0, Number(text)) || null)
    setText(null)
  }

  return (
    <label className="flex h-12 min-w-0 items-center gap-2 rounded-xl bg-secondary px-4 focus-within:ring-2 focus-within:ring-ring sm:flex-1">
      <span className="text-[15px] text-muted-foreground">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        placeholder={placeholder}
        value={text ?? value ?? ''}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="w-full min-w-0 bg-transparent text-base font-semibold text-foreground outline-none [appearance:textfield] placeholder:font-normal placeholder:text-muted-foreground [&::-webkit-inner-spin-button]:appearance-none"
      />
      <span className="shrink-0 text-sm text-muted-foreground">{rent ? '$/mois' : '$'}</span>
    </label>
  )
}
