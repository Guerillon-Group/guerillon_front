import {
  Bath,
  BedDouble,
  Building2,
  CalendarDays,
  Car,
  ClipboardCheck,
  FileText,
  Home,
  LandPlot,
  Layers,
  Maximize,
  ShieldCheck,
  Sofa,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

import { money, plural } from '@/lib/dashboard'
import { listingReference, type Listing } from '@/lib/properties'

type Row = { icon: LucideIcon; label: string; value: string }

/** Seules les informations renseignées par l'annonceur donnent une ligne. */
function rows(listing: Listing): Row[] {
  const { pricing } = listing
  const living = [
    listing.livingRooms && plural(listing.livingRooms, 'salon'),
    listing.kitchens && plural(listing.kitchens, 'cuisine'),
    listing.balconies && plural(listing.balconies, 'balcon'),
  ].filter(Boolean)
  const cars = [
    listing.garages && plural(listing.garages, 'garage'),
    listing.parking && plural(listing.parking, 'place de parking', 'places de parking'),
  ].filter(Boolean)
  const floors = [
    listing.floorNumber && `Étage ${listing.floorNumber}`,
    listing.floors && `${plural(listing.floors, 'niveau', 'niveaux')} dans le bâtiment`,
  ].filter(Boolean)
  const fees = [
    pricing?.cleaning && `Ménage ${money(pricing.cleaning)} par séjour.`,
    pricing?.extraGuest && `Voyageur supplémentaire ${money(pricing.extraGuest)} par nuit.`,
  ].filter(Boolean)

  const all: (Row | false | undefined | 0 | '')[] = [
    { icon: Home, label: 'Type de bien', value: `${listing.type}, ${listing.status.toLocaleLowerCase('fr-FR')}` },
    listing.surface > 0 && { icon: Maximize, label: 'Surface', value: `${listing.surface.toLocaleString('fr-FR')} m²` },
    listing.landArea && { icon: LandPlot, label: 'Terrain', value: `${listing.landArea.toLocaleString('fr-FR')} m²` },
    listing.beds > 0 && { icon: BedDouble, label: 'Chambres', value: String(listing.beds) },
    listing.baths > 0 && { icon: Bath, label: 'Salles de bain', value: String(listing.baths) },
    living.length > 0 && { icon: Sofa, label: 'Autres pièces', value: living.join(', ') },
    cars.length > 0 && { icon: Car, label: 'Stationnement', value: cars.join(', ') },
    floors.length > 0 && { icon: Layers, label: 'Étages', value: floors.join(', ') },
    listing.constructionYear && { icon: Building2, label: 'Construction', value: String(listing.constructionYear) },
    listing.condition && { icon: ClipboardCheck, label: 'État', value: listing.condition },
    listing.verified && {
      icon: ShieldCheck,
      label: 'Titre',
      value: 'Titre confronté au cadastre et visite réalisée par nos équipes.',
    },
    fees.length > 0 && { icon: Wallet, label: 'Frais de séjour', value: fees.join('\n') },
    pricing?.deposit && {
      icon: CalendarDays,
      label: 'Dépôt de garantie',
      value: `${money(pricing.deposit)}, remboursable.`,
    },
    { icon: FileText, label: 'Référence', value: listingReference(listing) },
  ]
  return all.filter((row): row is Row => Boolean(row))
}

export function FactTable({ listing }: { listing: Listing }) {
  return (
    <dl className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
      {rows(listing).map(({ icon: Icon, label, value }) => (
        <div key={label} className="grid gap-1 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:items-center sm:gap-6 sm:py-5">
          <dt className="flex items-center gap-3 text-base font-semibold text-foreground sm:text-lg">
            <Icon className="size-5 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
            {label}
          </dt>
          <dd className="pl-8 text-base leading-relaxed whitespace-pre-line text-muted-foreground sm:pl-0">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
