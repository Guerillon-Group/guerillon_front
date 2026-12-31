'use client'

import type { LucideIcon } from 'lucide-react'
import { Select } from '@base-ui/react/select'
import { Check, ChevronDown } from 'lucide-react'

import { cn } from '@/lib/utils'

export type MenuOption = { value: string; label: string; hint?: string; icon?: LucideIcon }

/** Aspect commun aux listes déroulantes et aux suggestions. */
export const menuPopupClass =
  'max-h-[min(22rem,var(--available-height))] w-(--anchor-width) min-w-60 max-w-(--available-width) origin-(--transform-origin) overflow-y-auto rounded-2xl bg-popover p-2 text-popover-foreground shadow-[0_16px_48px_rgba(22,56,30,0.2)] ring-1 ring-border outline-none transition-[opacity,transform] duration-150 data-ending-style:-translate-y-1 data-ending-style:opacity-0 data-starting-style:-translate-y-1 data-starting-style:opacity-0 motion-reduce:transition-none'

export const menuItemClass =
  'group flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 outline-none select-none data-highlighted:bg-secondary'

/** Contenu d'une ligne : pastille avec icône, libellé et précision. */
export function MenuOptionContent({ option }: { option: MenuOption }) {
  const Icon = option.icon
  return (
    <>
      {Icon && (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary transition-colors group-data-highlighted:bg-card group-data-selected:bg-primary group-data-selected:text-accent">
          <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] leading-5 font-medium text-foreground group-data-selected:font-semibold">
          {option.label}
        </span>
        {option.hint && <span className="block truncate text-[13px] leading-5 text-muted-foreground">{option.hint}</span>}
      </span>
    </>
  )
}

export function SelectMenu({
  label,
  showLabel = false,
  value,
  onChange,
  options,
  align = 'start',
  sideOffset = 8,
  className,
}: {
  label: string
  /** Affiche le libellé au-dessus de la valeur, dans le bouton. */
  showLabel?: boolean
  value: string
  onChange: (value: string) => void
  options: MenuOption[]
  align?: 'start' | 'end'
  sideOffset?: number
  className?: string
}) {
  const selected = options.find((option) => option.value === value)

  return (
    <Select.Root items={options} value={value} onValueChange={(next) => onChange(next ?? '')} modal={false}>
      <Select.Trigger
        aria-label={`${label} : ${selected?.label ?? ''}`}
        className={cn(
          'group flex cursor-pointer items-center justify-between gap-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
          className,
        )}
      >
        <span className="min-w-0">
          {showLabel && <span className="block text-base font-semibold text-foreground md:text-lg">{label}</span>}
          <span className="block truncate">{selected?.label}</span>
        </span>
        <ChevronDown
          className="size-4 shrink-0 transition-transform duration-200 group-data-popup-open:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </Select.Trigger>

      <Select.Portal>
        <Select.Positioner
          alignItemWithTrigger={false}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={16}
          className="z-[1300] outline-none"
        >
          <Select.Popup className={menuPopupClass}>
            <Select.List>
              {options.map((option) => (
                <Select.Item key={option.value} value={option.value} label={option.label} className={menuItemClass}>
                  <MenuOptionContent option={option} />
                  <Select.ItemIndicator className="shrink-0 pr-1 text-accent">
                    <Check className="size-5" strokeWidth={2.5} aria-hidden="true" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  )
}
