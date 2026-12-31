'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check } from 'lucide-react'

import { AuthModal } from '@/components/auth/auth-modal'
import { ListingPhoto } from '@/components/listing-photo'
import { RatingBadge } from '@/components/property/reviews'
import { Button } from '@/components/ui/button'
import { hasReviews, type Listing } from '@/lib/properties'
import { cn } from '@/lib/utils'

export const sectionTitle = 'font-display text-2xl font-semibold tracking-tight text-foreground md:text-[28px]'
export const actionClass = 'h-12 rounded-xl px-8 text-base font-semibold'
export const secondaryClass = 'h-12 rounded-xl border-primary bg-card px-5 text-base font-semibold text-primary'

/** Étapes numérotées reliées par une ligne ; l'étape en cours est plus grande. */
export function FlowSteps({ steps, current, label }: { steps: string[]; current: number; label: string }) {
  return (
    <ol aria-label={label} className="mx-auto grid max-w-3xl auto-cols-fr grid-flow-col">
      {steps.map((step, index) => {
        const done = index < current
        const active = index === current
        return (
          <li key={step} aria-current={active ? 'step' : undefined} className="relative flex flex-col items-center gap-2 text-center">
            {index > 0 && (
              <span
                aria-hidden="true"
                className={cn('absolute top-6 right-1/2 h-0.5 w-full -translate-y-1/2', index <= current ? 'bg-primary' : 'bg-primary/15')}
              />
            )}
            <span className="relative flex size-12 items-center justify-center">
              <span
                className={cn(
                  'flex items-center justify-center rounded-full font-semibold',
                  active ? 'size-12 bg-primary text-lg text-primary-foreground' : 'size-8 text-sm',
                  done && 'bg-primary text-primary-foreground',
                  !active && !done && 'bg-[#dfe7e0] text-muted-foreground',
                )}
              >
                {done ? <Check className="size-4" aria-hidden="true" /> : index + 1}
              </span>
            </span>
            <span className={cn('text-[15px]', active ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
              {step}
              {done && <span className="sr-only">, terminé</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export function FlowPage({
  listing,
  steps,
  aside,
  children,
}: {
  listing: Listing
  steps?: React.ReactNode
  aside: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pt-6 md:px-6 md:pt-10">
      <Link
        href={`/biens/${listing.slug}`}
        className="inline-flex h-11 items-center gap-2 rounded-lg text-[15px] font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
        Retour à l’annonce
      </Link>
      {steps && <div className="mt-6">{steps}</div>}
      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-24">
        <div className="min-w-0">{children}</div>
        <aside aria-label="Récapitulatif" className="lg:sticky lg:top-28">
          {aside}
        </aside>
      </div>
    </div>
  )
}

/** Carte du bien, à droite du parcours. */
export function ListingSummary({ listing, children }: { listing: Listing; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-card p-5 shadow-[0_2px_20px_rgba(22,56,30,0.12)]">
      <div className="flex gap-4">
        <div className="relative size-28 shrink-0 overflow-hidden rounded-xl">
          <ListingPhoto src={listing.image} alt="" sizes="112px" />
        </div>
        <div className="min-w-0 py-1">
          <p className="line-clamp-2 font-semibold text-foreground">{listing.title}</p>
          <p className="mt-1 truncate text-[15px] text-muted-foreground">
            {listing.district}, {listing.city}
          </p>
          {hasReviews(listing) && (
            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <RatingBadge rating={listing.rating} />
              {listing.reviews} avis
            </div>
          )}
        </div>
      </div>
      {children}
    </div>
  )
}

export function Lines({ items, total }: { items: { label: string; value: string }[]; total?: { label: string; value: string } }) {
  return (
    <dl className="mt-5 grid gap-3 text-[15px]">
      {items.map((item) => (
        <div key={item.label} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="text-right font-medium text-foreground">{item.value}</dd>
        </div>
      ))}
      {total && (
        <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4 text-base font-semibold text-foreground">
          <dt>{total.label}</dt>
          <dd className="text-xl tabular-nums">{total.value}</dd>
        </div>
      )}
    </dl>
  )
}

export function FlowError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="mb-6 rounded-xl bg-destructive/5 px-4 py-3 text-[15px] text-destructive">
      {message}
    </p>
  )
}

export function SignInNotice({ reason }: { reason: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-secondary p-5">
      <p className="max-w-[42ch] text-[15px] text-foreground">{reason}</p>
      <Button type="button" className="h-11 rounded-xl px-5 text-[15px] font-semibold" onClick={() => setOpen(true)}>
        Se connecter
      </Button>
      <AuthModal open={open} onOpenChange={setOpen} />
    </div>
  )
}

export function apiErrorMessage(error: unknown, fallback: string) {
  const err = error as {
    isAxiosError?: boolean
    message?: string
    response?: { data?: { message?: string; errors?: Record<string, string[]> } }
  }
  const data = err?.response?.data
  return Object.values(data?.errors ?? {}).flat()[0] || data?.message || (err?.isAxiosError ? '' : err?.message) || fallback
}

export const isUnauthenticated = (error: unknown) =>
  (error as { response?: { status?: number } })?.response?.status === 401
