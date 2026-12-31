import type { Draft } from '@/components/publish/draft'
import { cn } from '@/lib/utils'

type Shape = 'house' | 'building' | 'land'

const shapes: Partial<Record<Draft['type'], Shape>> = {
  Maison: 'house',
  Villa: 'house',
  Ferme: 'house',
  Studio: 'house',
  Terrain: 'land',
}

const outlines: Record<Shape, string> = {
  house: 'M24 68V38L46 20l22 18v30',
  building: 'M28 68V14h36v54',
  land: 'M18 68l10-20h40l10 20',
}

const details: Record<Shape, string> = {
  house: 'M41 68V53h10v15M31 43h7v7h-7zM54 43h7v7h-7z',
  building: 'M41 68V56h10v12M34 21h7v7h-7zM51 21h7v7h-7zM34 32h7v7h-7zM51 32h7v7h-7zM34 43h7v7h-7zM51 43h7v7h-7z',
  land: 'M38 48l-5 20M48 48v20M58 48l5 20M23 58h50',
}

/** Ce que les photos « allument » : les fenêtres, ou l'arbre d'un terrain. */
const lights: Record<Shape, string> = {
  house: 'M31 43h7v7h-7zM54 43h7v7h-7z',
  building: 'M34 21h7v7h-7zM51 21h7v7h-7zM34 32h7v7h-7zM51 32h7v7h-7zM34 43h7v7h-7zM51 43h7v7h-7z',
  land: 'M48 48V36M48 38a9 9 0 1 1 .01 0z',
}

/**
 * Le bien se construit au fil du formulaire : contour (type), repère (adresse),
 * ouvertures (caractéristiques), lumières (photos), panneau (publication).
 */
export function PropertySketch({ type, step, className }: { type: Draft['type']; step: number; className?: string }) {
  const shape = shapes[type] ?? 'building'

  const line = (index: number) =>
    cn(
      'transition-[stroke,fill] duration-500 motion-reduce:transition-none',
      index < step ? 'stroke-primary' : index === step ? 'stroke-accent' : 'stroke-primary/30 [stroke-dasharray:2_3]',
    )

  return (
    <svg
      viewBox="0 0 96 72"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={outlines[shape]} className={cn(line(0), step > 0 && 'fill-primary/8')} />
      <path d={details[shape]} className={line(2)} />
      {(step >= 3 || shape === 'land') && (
        <path d={lights[shape]} className={cn(line(3), step >= 3 && 'fill-accent')} />
      )}
      <path d="M10 68c-4-6-7-9-7-13a7 7 0 0 1 14 0c0 4-3 7-7 13z" className={cn(line(1), step > 1 && 'fill-primary/8')} />
      <circle cx="10" cy="55" r="1.5" className={line(1)} />
      <path d="M86 68V42M78 42h16v11H78z" className={cn(line(4), step === 4 && 'fill-accent/25')} />
      <path d="M1 71h94" className="stroke-primary" />
    </svg>
  )
}
