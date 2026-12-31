'use client'

import Link from 'next/link'
import { CalendarDays, KeyRound } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { money, plural, toAmount, type Operation } from '@/lib/dashboard'
import type { DashboardSummaryData } from '@/types/dashboard.types'
import { StatusText, panelClass } from './dashboard-ui'

const goldClass = 'h-12 rounded-xl bg-accent px-5 text-[15px] font-semibold text-accent-foreground hover:bg-accent/90'

type Fact = { label: string; onClick?: () => void }

function Statement({ sentence, facts, children }: { sentence: React.ReactNode; facts: Fact[]; children?: React.ReactNode }) {
  return (
    <section
      aria-label="Votre situation"
      className="grid gap-8 rounded-3xl bg-primary p-6 text-primary-foreground sm:p-9 lg:grid-cols-[minmax(0,1fr)_210px] lg:gap-12"
    >
      <div className="min-w-0">
        <p className="max-w-[20ch] font-display text-[clamp(1.75rem,1.2rem+2.2vw,2.75rem)] leading-[1.12] font-semibold tracking-[-0.03em] text-balance">
          {sentence}
        </p>
        {children}
      </div>
      {facts.length > 0 && (
        <ul className="flex flex-col divide-y divide-white/15 self-end border-t border-white/15 text-[15px] lg:border-t-0">
          {facts.map((fact) => (
            <li key={fact.label}>
              {fact.onClick ? (
                <button
                  type="button"
                  onClick={fact.onClick}
                  className="w-full cursor-pointer rounded-sm py-3 text-left underline decoration-white/35 underline-offset-4 outline-none hover:decoration-accent focus-visible:ring-3 focus-visible:ring-accent"
                >
                  {fact.label}
                </button>
              ) : (
                <span className="block py-3 text-white/85">{fact.label}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function OwnerStatement({
  summary,
  payout,
  onPayout,
  onOpen,
}: {
  summary: DashboardSummaryData
  payout: 'idle' | 'sending' | 'sent' | 'error'
  onPayout: () => void
  onOpen: (tab: 'biens' | 'activites') => void
}) {
  const finance = summary.financialOverview
  const total = toAmount(finance?.total_earnings)
  const online = summary.quickStats?.properties_published ?? 0
  const facts: Fact[] = [
    { label: plural(online, 'bien en ligne', 'biens en ligne'), onClick: () => onOpen('biens') },
    { label: plural(finance?.rented_count ?? 0, 'réservation'), onClick: () => onOpen('activites') },
    { label: plural(finance?.sold_count ?? 0, 'vente engagée', 'ventes engagées'), onClick: () => onOpen('activites') },
  ]
  const parts = [
    { label: 'Location', amount: toAmount(finance?.rent_revenue), color: 'bg-[#dfe9e1]' },
    { label: 'Vente', amount: toAmount(finance?.sales_revenue), color: 'bg-accent' },
  ]

  if (total <= 0) {
    return (
      <Statement
        facts={online > 0 ? facts : []}
        sentence={online > 0 ? 'Vos biens sont en ligne, sans revenu pour l’instant.' : 'Aucun de vos biens n’est en ligne.'}
      >
        <Button nativeButton={false} render={<Link href="/publier" />} className={`mt-7 ${goldClass}`}>
          Publier un bien
        </Button>
      </Statement>
    )
  }

  return (
    <Statement
      facts={facts}
      sentence={
        <>
          Vos biens vous ont rapporté <span className="whitespace-nowrap">{money(total)}.</span>
        </>
      }
    >
      <div className="mt-8 max-w-xl">
        <div className="flex h-3 gap-0.5" aria-hidden="true">
          {parts
            .filter((part) => part.amount > 0)
            .map((part) => (
              <span key={part.label} className={`min-w-1.5 rounded-[4px] ${part.color}`} style={{ flexGrow: part.amount, flexBasis: 0 }} />
            ))}
        </div>
        <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3">
          {parts.map((part) => (
            <div key={part.label}>
              <dt className="flex items-center gap-2 text-sm text-white/80">
                <span className={`size-2.5 rounded-[3px] ${part.color}`} aria-hidden="true" />
                {part.label}
              </dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{money(part.amount)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 print:hidden">
        <Button type="button" onClick={onPayout} disabled={payout === 'sending' || payout === 'sent'} className={goldClass}>
          {payout === 'sending' ? 'Envoi…' : payout === 'sent' ? 'Virement demandé' : 'Demander un virement'}
        </Button>
        <p role="status" className="text-[15px] text-white/85">
          {payout === 'sent' && 'Notre équipe vous répondra.'}
          {payout === 'error' && 'La demande n’est pas partie. Réessayez.'}
        </p>
      </div>
    </Statement>
  )
}

export function BuyerStatement({
  summary,
  favorites,
  onOpen,
}: {
  summary: DashboardSummaryData
  favorites: number
  onOpen: (tab: 'biens' | 'activites') => void
}) {
  const bookings = summary.quickStats?.total_bookings ?? 0
  const purchases = summary.quickStats?.total_purchases ?? 0
  const offers = toAmount(summary.metrics.find((metric) => metric.key === 'active_offers')?.value)
  const parts = [bookings && plural(bookings, 'réservation'), purchases && plural(purchases, 'achat')].filter(Boolean)

  return (
    <Statement
      sentence={parts.length > 0 ? `Vous avez ${parts.join(' et ')}.` : 'Vous n’avez pas encore réservé ni acheté.'}
      facts={[
        ...(favorites > 0 ? [{ label: plural(favorites, 'favori'), onClick: () => onOpen('biens') }] : []),
        ...(offers > 0 ? [{ label: plural(offers, 'offre en cours', 'offres en cours'), onClick: () => onOpen('activites') }] : []),
      ]}
    >
      <Button nativeButton={false} render={<Link href="/carte" />} className={`mt-7 print:hidden ${goldClass}`}>
        Explorer la carte
      </Button>
    </Statement>
  )
}

export function OperationList({ operations, buyer }: { operations: Operation[]; buyer: boolean }) {
  if (operations.length === 0) {
    return (
      <p className="py-6 text-[15px] leading-relaxed text-muted-foreground">
        {buyer
          ? 'Vos réservations et vos achats apparaîtront ici dès la première demande.'
          : 'Les réservations et les offres reçues sur vos biens apparaîtront ici.'}
      </p>
    )
  }

  return (
    <ul className="divide-y divide-border">
      {operations.map((item) => {
        const Icon = item.kind === 'booking' ? CalendarDays : KeyRound
        return (
          <li key={item.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
              <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              {item.href || item.slug ? (
                <Link
                  href={item.href ?? `/biens/${item.slug}`}
                  className="block truncate rounded-sm text-[15px] font-semibold text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30"
                >
                  {item.title}
                </Link>
              ) : (
                <p className="truncate text-[15px] font-semibold text-foreground">{item.title}</p>
              )}
              <p className="text-sm text-muted-foreground">
                <span className="sr-only">{item.kind === 'booking' ? 'Réservation. ' : 'Vente. '}</span>
                {item.detail}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-[15px] font-semibold tabular-nums text-foreground">{item.amount}</span>
              <StatusText tone={item.tone}>{item.status}</StatusText>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Ce que l'équipe MBIYO examine en ce moment. */
export function FileProgress({ summary, onOpen }: { summary: DashboardSummaryData; onOpen: () => void }) {
  const { pending_documents: documents = 0, pending_requests: requests = 0 } = summary.quickStats ?? {}
  return (
    <section className={panelClass}>
      <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-primary">En cours d’examen</h2>
      {documents + requests === 0 ? (
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">Aucun document ni demande en attente de réponse.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {documents > 0 && (
            <li>
              <StatusText tone="waiting">{plural(documents, 'document')}</StatusText>
            </li>
          )}
          {requests > 0 && (
            <li>
              <StatusText tone="waiting">{plural(requests, 'demande')}</StatusText>
            </li>
          )}
        </ul>
      )}
      <Button type="button" variant="outline" className="mt-6 h-11 w-full rounded-xl bg-card text-[15px] font-semibold text-primary print:hidden" onClick={onOpen}>
        Ouvrir mon dossier
      </Button>
    </section>
  )
}
