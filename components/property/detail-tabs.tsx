'use client'

import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'

export type DetailTab = { id: string; label: string }

/** Onglets collés sous l'en-tête ; l'onglet actif suit la section à l'écran. */
export function DetailTabs({ tabs, action }: { tabs: DetailTab[]; action: string }) {
  const [active, setActive] = useState(tabs[0].id)
  const [pastCard, setPastCard] = useState(false)

  useEffect(() => {
    const update = () => {
      const line = window.innerHeight * 0.35
      const current = tabs.filter(({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line)
      setActive((current.at(-1) ?? tabs[0]).id)
      const card = document.getElementById('reserver')
      setPastCard(Boolean(card && card.getBoundingClientRect().bottom < 150))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [tabs])

  return (
    <div className="sticky top-16 z-30 -mx-4 mt-6 bg-background px-4 md:top-20 md:-mx-6 md:mt-10 md:px-6">
      <div className="flex items-center justify-between gap-6 border-b border-border">
        <nav aria-label="Sections de la fiche" className="hide-scrollbar flex gap-6 overflow-x-auto">
          {tabs.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active === id ? 'location' : undefined}
              className={cn(
                '-mb-px shrink-0 border-b-2 py-3.5 text-base font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-inset md:text-lg',
                active === id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </a>
          ))}
        </nav>
        {pastCard && (
          <a
            href="#reserver"
            className="hidden h-10 shrink-0 items-center rounded-xl bg-primary px-5 text-[15px] font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/30 lg:flex"
          >
            {action}
          </a>
        )}
      </div>
    </div>
  )
}
