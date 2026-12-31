'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Autocomplete } from '@base-ui/react/autocomplete'
import { Briefcase, Building2, House, KeyRound, Loader2, MapPin, Search, Sprout, TreePalm } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  MenuOptionContent,
  SelectMenu,
  menuItemClass,
  menuPopupClass,
  type MenuOption,
} from '@/components/ui/select-menu'
import { budgetSteps } from '@/lib/filters'
import { cn } from '@/lib/utils'

const types = [
  { id: 'Appartement', label: 'Appartement', icon: Building2 },
  { id: 'Villa', label: 'Villa', icon: TreePalm },
  { id: 'Maison', label: 'Maison', icon: House },
  { id: 'Terrain', label: 'Terrain', icon: Sprout },
  { id: 'Bureau', label: 'Bureau', icon: Briefcase },
]
const projects: MenuOption[] = [
  { value: 'À louer', label: 'Louer', hint: 'Au mois', icon: KeyRound },
  { value: 'À vendre', label: 'Acheter', hint: 'Devenir propriétaire', icon: House },
]

const upTo = (amounts: number[], unit: string): MenuOption[] => [
  { value: '', label: 'Indifférent' },
  ...amounts.map((amount) => ({ value: String(amount), label: `Jusqu’à ${amount.toLocaleString('fr-FR')} ${unit}` })),
]
const budgets: Record<string, MenuOption[]> = {
  'À louer': upTo(budgetSteps.rent, '$/mois'),
  'À vendre': upTo(budgetSteps.sale, '$'),
}

const cities: MenuOption[] = [
  { value: 'Goma', label: 'Goma', hint: 'Nord-Kivu', icon: MapPin },
  { value: 'Kinshasa', label: 'Kinshasa', hint: 'Capitale', icon: MapPin },
  { value: 'Bukavu', label: 'Bukavu', hint: 'Sud-Kivu', icon: MapPin },
  { value: 'Lubumbashi', label: 'Lubumbashi', hint: 'Haut-Katanga', icon: MapPin },
]

const fieldClass =
  'w-full flex-1 rounded-xl px-4 py-2 text-base text-muted-foreground transition-colors hover:bg-secondary/60 data-popup-open:bg-secondary md:w-auto md:min-w-0'

export function HeroSearch() {
  const router = useRouter()
  const [type, setType] = useState('')
  const [where, setWhere] = useState('')
  const [project, setProject] = useState(projects[0].value)
  const [budget, setBudget] = useState('')
  const [pending, startTransition] = useTransition()

  // Un loyer et un prix d'achat n'ont pas les mêmes montants : le budget repart à zéro.
  function changeProject(next: string) {
    if (next === project) return
    setProject(next)
    setBudget('')
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const query = new URLSearchParams({ transaction: project })
    if (where.trim()) query.set('q', where.trim())
    if (type) query.set('type', type)
    if (budget) query.set('maxPrice', budget)
    startTransition(() => router.push(`/carte?${query}`))
  }

  return (
    <form onSubmit={submit} aria-label="Rechercher un bien" aria-busy={pending}>
      {/* La barre des types chevauche la photo et la boîte de recherche. */}
      <div
        role="group"
        aria-label="Type de bien"
        className="hide-scrollbar relative z-10 mx-auto flex w-fit max-w-[calc(100%-2rem)] gap-1 overflow-x-auto rounded-[32px] bg-black/40 px-3 py-3 backdrop-blur-xl md:gap-3 md:px-6 md:py-4"
      >
        {types.map(({ id, label, icon: Icon }) => {
          const selected = id === type
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={() => setType(selected ? '' : id)}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-3xl px-4 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none md:text-base',
                selected ? 'bg-white text-foreground' : 'text-white hover:bg-white/15',
              )}
            >
              <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
              {label}
            </button>
          )
        })}
      </div>

      <div className="-mt-8 flex flex-col gap-1 rounded-3xl bg-card p-4 pt-12 shadow-[0_2px_20px_rgba(22,56,30,0.16)] md:flex-row md:items-center md:gap-4 md:pt-11">
        <PlaceField value={where} onChange={setWhere} />

        <Rule />
        <SelectMenu
          showLabel
          label="Projet"
          value={project}
          onChange={changeProject}
          options={projects}
          sideOffset={18}
          className={fieldClass}
        />
        <Rule />
        <SelectMenu
          showLabel
          label="Budget"
          value={budget}
          onChange={setBudget}
          options={budgets[project]}
          sideOffset={18}
          className={fieldClass}
        />

        <Button type="submit" disabled={pending} className="mt-2 h-14 gap-2 rounded-xl px-6 text-lg md:mt-0">
          {pending ? (
            <Loader2 className="size-6 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="size-6" aria-hidden="true" />
          )}
          Rechercher
        </Button>
      </div>
    </form>
  )
}

/** Saisie libre, avec les grandes villes en suggestion. */
function PlaceField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Autocomplete.Root
      items={cities}
      itemToStringValue={(city) => city.label}
      value={value}
      onValueChange={onChange}
      openOnInputClick
    >
      <label className="flex flex-[1.5] flex-col rounded-xl px-4 py-2 transition-colors focus-within:bg-secondary hover:bg-secondary/60">
        <span className="text-base font-semibold text-foreground md:text-lg">Lieu</span>
        <Autocomplete.Input
          placeholder="Ville ou quartier"
          className="w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>

      <Autocomplete.Portal>
        <Autocomplete.Positioner align="start" alignOffset={-16} sideOffset={26} collisionPadding={16} className="z-50 outline-none">
          <Autocomplete.Popup className={cn(menuPopupClass, 'w-[calc(var(--anchor-width)+2rem)] data-empty:hidden')}>
            <Autocomplete.List>
              {(city: MenuOption) => (
                <Autocomplete.Item key={city.value} value={city} className={menuItemClass}>
                  <MenuOptionContent option={city} />
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}

function Rule() {
  return <span aria-hidden="true" className="mx-4 h-px shrink-0 bg-border md:mx-0 md:h-12 md:w-px" />
}
