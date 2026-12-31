import { Check } from 'lucide-react'

import { PropertySketch } from '@/components/publish/property-sketch'
import { steps, stepValue, type Draft } from '@/components/publish/draft'
import { cn } from '@/lib/utils'

export function PublishStepper({
  draft,
  step,
  reached,
  canGoTo,
  onGoTo,
}: {
  draft: Draft
  step: number
  /** Étape la plus avancée déjà ouverte. */
  reached: number
  canGoTo: (target: number) => boolean
  onGoTo: (target: number) => void
}) {
  return (
    <div className="sticky top-16 z-40 border-b border-border bg-background/95 backdrop-blur-md md:top-20">
      <nav
        aria-label="Étapes de l’annonce"
        className="mx-auto flex w-full max-w-[880px] items-end gap-3 px-4 pt-3 md:gap-5 md:px-6"
      >
        <PropertySketch type={draft.type} step={step} className="h-14 w-[75px] shrink-0 md:h-[72px] md:w-24" />

        <div className="min-w-0 flex-1">
          <p className="flex items-baseline justify-between gap-3 md:hidden" aria-hidden="true">
            <span className="truncate text-base font-semibold text-foreground">{steps[step]}</span>
            <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
              {step + 1} sur {steps.length}
            </span>
          </p>

          <ol className="grid grid-cols-5 gap-1 md:grid-cols-[1.1fr_1.1fr_1.2fr_0.8fr_0.9fr] md:gap-2">
            {steps.map((label, index) => {
              const current = index === step
              const done = index < step
              const value = index <= reached ? stepValue(draft, index) : ''
              return (
                <li key={label} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onGoTo(index)}
                    disabled={current || !canGoTo(index)}
                    aria-current={current ? 'step' : undefined}
                    className="group flex h-9 w-full flex-col justify-end text-left outline-none enabled:cursor-pointer md:h-16"
                  >
                    <span className="w-full min-w-0 rounded-lg group-focus-visible:ring-2 group-focus-visible:ring-ring max-md:sr-only md:px-1 md:pb-2">
                      <span
                        className={cn(
                          'flex items-center gap-1 text-sm transition-colors',
                          current ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground',
                          'group-enabled:text-primary group-enabled:group-hover:underline group-enabled:underline-offset-4',
                        )}
                      >
                        {label}
                        {done && (
                          <>
                            <Check className="size-3.5 shrink-0 text-accent" strokeWidth={3} aria-hidden="true" />
                            <span className="sr-only">, terminé</span>
                          </>
                        )}
                      </span>
                      <span className="block h-5 truncate text-[13px] leading-5 text-muted-foreground">{value}</span>
                    </span>
                    {/* Le sol sur lequel le bien est posé : il se remplit étape par étape. */}
                    <span
                      className={cn(
                        'h-1 w-full rounded-t-full transition-colors duration-500 motion-reduce:transition-none',
                        'group-focus-visible:ring-2 group-focus-visible:ring-ring md:group-focus-visible:ring-0',
                        current ? 'bg-accent' : done ? 'bg-primary' : 'bg-primary/15',
                      )}
                    />
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      </nav>
    </div>
  )
}
