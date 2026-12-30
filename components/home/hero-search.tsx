'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Briefcase, Building2, ChevronDown, House, Loader2, Search, Sprout, TreePalm } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const types = [
  { id: 'Appartement', label: 'Appartement', icon: Building2 },
  { id: 'Villa', label: 'Villa', icon: TreePalm },
  { id: 'Maison', label: 'Maison', icon: House },
  { id: 'Terrain', label: 'Terrain', icon: Sprout },
  { id: 'Bureau', label: 'Bureau', icon: Briefcase },
]
const projects = [
  { value: 'À louer', label: 'Louer' },
  { value: 'À vendre', label: 'Acheter' },
]
const budgets = [
  { value: '', label: 'Indifférent' },
  ...[1000, 2500, 100000, 400000].map((amount) => ({
    value: String(amount),
    label: `Jusqu’à ${amount.toLocaleString('fr-FR')} $`,
  })),
]
const suggestedCities = ['Goma', 'Kinshasa', 'Bukavu', 'Lubumbashi']

export function HeroSearch() {
  const router = useRouter()
  const [type, setType] = useState('')
  const [where, setWhere] = useState('')
  const [project, setProject] = useState(projects[0].value)
  const [budget, setBudget] = useState('')
  const [pending, startTransition] = useTransition()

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
        <label className="flex flex-[1.5] flex-col rounded-xl px-4 py-2 focus-within:bg-secondary">
          <span className="text-base font-semibold text-foreground md:text-lg">Lieu</span>
          <input
            list="hero-cities"
            value={where}
            onChange={(event) => setWhere(event.target.value)}
            placeholder="Ville ou quartier"
            className="w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
          />
          <datalist id="hero-cities">
            {suggestedCities.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>
        </label>

        <Rule />
        <SelectField label="Projet" value={project} onChange={setProject} options={projects} />
        <Rule />
        <SelectField label="Budget" value={budget} onChange={setBudget} options={budgets} />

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

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <label className="relative flex flex-1 flex-col rounded-xl px-4 py-2 focus-within:bg-secondary">
      <span className="text-base font-semibold text-foreground md:text-lg">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full cursor-pointer appearance-none truncate bg-transparent pr-6 text-base text-muted-foreground outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 bottom-3 size-4 text-muted-foreground" aria-hidden="true" />
    </label>
  )
}

function Rule() {
  return <span aria-hidden="true" className="mx-4 h-px shrink-0 bg-border md:mx-0 md:h-12 md:w-px" />
}
