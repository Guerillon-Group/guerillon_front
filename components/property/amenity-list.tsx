'use client'

import { useState } from 'react'
import {
  Armchair,
  ArrowUpDown,
  Bath,
  Cctv,
  Check,
  Dumbbell,
  Fence,
  Flower2,
  ShieldCheck,
  Snowflake,
  Sun,
  TreePalm,
  Utensils,
  Waves,
  WavesLadder,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react'

import { outlineClass } from './clamped-text'

const icons: Record<string, LucideIcon> = {
  Piscine: WavesLadder,
  Internet: Wifi,
  Ascenseur: ArrowUpDown,
  Jacuzzi: Bath,
  Caméra: Cctv,
  Climatisation: Snowflake,
  Générateur: Zap,
  'Panneaux solaires': Sun,
  'Cuisine équipée': Utensils,
  Meublé: Armchair,
  'Vue sur mer': Waves,
  'Vue sur lac': Waves,
  Terrasse: TreePalm,
  Balcon: Fence,
  Jardin: Flower2,
  'Salle de sport': Dumbbell,
  Sécurité: ShieldCheck,
}

const VISIBLE = 6

export function AmenityList({ items }: { items: string[] }) {
  const [open, setOpen] = useState(false)
  const shown = open ? items : items.slice(0, VISIBLE)

  return (
    <>
      <ul className="mt-3 grid grid-cols-1 min-[420px]:grid-cols-2">
        {shown.map((name) => {
          const Icon = icons[name] ?? Check
          return (
            <li key={name} className="flex min-h-13 items-center gap-3 text-base text-foreground">
              <Icon className="size-5 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
              {name}
            </li>
          )
        })}
      </ul>
      {items.length > VISIBLE && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`mt-3 ${outlineClass}`}>
          {open ? 'Réduire la liste' : `Voir les ${items.length} équipements`}
        </button>
      )}
    </>
  )
}
