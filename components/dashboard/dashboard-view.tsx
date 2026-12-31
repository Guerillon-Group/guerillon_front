'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowLeftRight, FolderCheck, Heart, House, LayoutDashboard, Printer } from 'lucide-react'

import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Button } from '@/components/ui/button'
import { SelectMenu } from '@/components/ui/select-menu'
import { toOperations } from '@/lib/dashboard'
import { cn, resolveImageUrl } from '@/lib/utils'
import { useDashboardSummary } from '@/mutations/useDashboardMutations'
import { ownerService } from '@/services/owner.service'
import { useAuthStore } from '@/stores/useAuthStore'
import { useSavedHydration, useSavedStore } from '@/stores/useSavedStore'
import { LoadError, Skeleton, panelClass } from './dashboard-ui'
import { BuyerStatement, FileProgress, OperationList, OwnerStatement } from './overview'
import { OwnerKycPanel } from './owner-kyc-panel'
import { PropertyPortfolio } from './property-portfolio'

type UserRole = 'agent' | 'proprietaire' | 'acheteur'
type Tab = 'apercu' | 'biens' | 'activites' | 'dossier'

const roles: { value: UserRole; label: string; hint: string }[] = [
  { value: 'proprietaire', label: 'Propriétaire', hint: 'Je loue ou je vends mes biens' },
  { value: 'agent', label: 'Agent', hint: 'Je gère des biens confiés' },
  { value: 'acheteur', label: 'Acheteur', hint: 'Je cherche, je réserve, j’achète' },
]

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.trim().slice(0, 2)).toUpperCase()
}

export function DashboardView() {
  const { user, initializeAuth } = useAuthStore()
  const [role, setRole] = useState<UserRole>('agent')
  const [tab, setTab] = useState<Tab>('apercu')
  const [payout, setPayout] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const favorites = useSavedStore((state) => state.favorites)
  useSavedHydration()

  useEffect(() => {
    initializeAuth()
  }, [initializeAuth])

  useEffect(() => {
    const value = user?.role?.toLowerCase() ?? ''
    if (/owner|proprio|proprietaire|bailleur/.test(value)) setRole('proprietaire')
    else if (/agency|agent/.test(value)) setRole('agent')
    else if (/client|buyer|acheteur/.test(value)) setRole('acheteur')
  }, [user?.role])

  const { data: summary, loading, error, refresh } = useDashboardSummary(role)

  const buyer = role === 'acheteur'
  const name = user?.name || 'Mon compte'
  const avatar = user?.avatar && !user.avatar.includes('placeholder') ? resolveImageUrl(user.avatar) : null
  const operationsLabel = buyer ? 'Réservations et achats' : 'Réservations et ventes'
  const operations = buyer
    ? toOperations(summary?.clientBookings, summary?.clientPurchases, true)
    : toOperations(summary?.ownerBookings, summary?.ownerSales, false)

  const tabs: { id: Tab; label: string; icon: typeof House }[] = [
    { id: 'apercu', label: 'Vue d’ensemble', icon: LayoutDashboard },
    { id: 'biens', label: buyer ? 'Favoris' : 'Mes biens', icon: buyer ? Heart : House },
    { id: 'activites', label: operationsLabel, icon: ArrowLeftRight },
    ...(buyer ? [] : [{ id: 'dossier' as const, label: 'Mon dossier', icon: FolderCheck }]),
  ]

  // Le virement est traité par l'équipe : on enregistre une vraie demande côté API.
  const requestPayout = async () => {
    if (!user?.id) return
    setPayout('sending')
    try {
      await ownerService.createOwnerRequest({
        owner_id: user.id,
        type: 'withdrawal',
        subject: 'Demande de virement',
        message: 'Demande de virement du solde disponible, envoyée depuis le tableau de bord.',
      })
      setPayout('sent')
    } catch {
      setPayout('error')
    }
  }

  // Sur mobile les onglets défilent : on garde l’onglet actif visible.
  const navRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const nav = navRef.current
    const active = nav?.querySelector<HTMLElement>('[aria-current]')
    if (nav && active) {
      const offset = active.getBoundingClientRect().left - nav.getBoundingClientRect().left
      nav.scrollBy({ left: offset - (nav.clientWidth - active.offsetWidth) / 2 })
    }
  }, [tab])

  const openTab = (next: Tab) => {
    setTab(next)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <SiteHeader />

      <main className="mx-auto grid w-full max-w-[1280px] flex-1 content-start gap-6 px-4 py-6 md:px-6 md:py-10 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-10 print:block">
        <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <div className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary font-display font-semibold text-accent">
              {avatar ? <Image src={avatar} alt="" width={48} height={48} className="size-full object-cover" /> : initials(name)}
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg leading-6 font-semibold text-primary">{name}</h1>
              {user?.email && <p className="truncate text-sm text-muted-foreground">{user.email}</p>}
            </div>
          </div>

          <SelectMenu
            label="Afficher mon espace"
            value={role}
            onChange={(value) => {
              if (!value) return
              setRole(value as UserRole)
              if (value === 'acheteur' && tab === 'dossier') setTab('apercu')
            }}
            options={roles}
            className="mt-5 h-12 w-full rounded-xl border border-input bg-card px-4 text-[15px] font-medium text-foreground print:hidden"
          />

          <nav ref={navRef} aria-label="Tableau de bord" className="-mx-4 mt-4 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0 print:hidden">
            <ul className="flex gap-1 lg:flex-col">
              {tabs.map(({ id, label, icon: Icon }) => {
                const active = tab === id
                return (
                  <li key={id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => openTab(id)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-[15px] whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-inset',
                        active ? 'bg-primary/8 font-semibold text-primary' : 'font-medium text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      {label}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0">
          {(tab === 'apercu' || tab === 'activites') &&
            (error ? (
              <LoadError message={error} onRetry={refresh} />
            ) : loading || !summary ? (
              <div className="flex flex-col gap-6">
                <span className="sr-only" role="status">
                  Chargement du tableau de bord
                </span>
                {tab === 'apercu' && <Skeleton className="h-80 rounded-3xl" />}
                <Skeleton className="h-64 rounded-3xl" />
              </div>
            ) : tab === 'apercu' ? (
              <div className="flex flex-col gap-6">
                {buyer ? (
                  <BuyerStatement summary={summary} favorites={favorites.length} onOpen={openTab} />
                ) : (
                  <OwnerStatement summary={summary} payout={payout} onPayout={requestPayout} onOpen={openTab} />
                )}

                <div className={cn('grid items-start gap-6', !buyer && 'xl:grid-cols-[minmax(0,1fr)_280px]')}>
                  <section className={panelClass}>
                    <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-primary">{operationsLabel}</h2>
                    <div className="mt-2">
                      <OperationList operations={operations.slice(0, 5)} buyer={buyer} />
                    </div>
                    {operations.length > 5 && (
                      <Button
                        type="button"
                        variant="outline"
                        className="mt-2 h-11 rounded-xl bg-card px-4 text-[15px] font-semibold text-primary print:hidden"
                        onClick={() => openTab('activites')}
                      >
                        Tout afficher
                      </Button>
                    )}
                  </section>
                  {!buyer && <FileProgress summary={summary} onOpen={() => openTab('dossier')} />}
                </div>
              </div>
            ) : (
              <section className={panelClass}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-primary">{operationsLabel}</h2>
                  {operations.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => window.print()}
                      className="h-11 gap-2 rounded-xl bg-card px-4 text-[15px] font-semibold text-primary print:hidden"
                    >
                      <Printer className="size-4" aria-hidden="true" />
                      Imprimer
                    </Button>
                  )}
                </div>
                <div className="mt-3">
                  <OperationList operations={operations} buyer={buyer} />
                </div>
              </section>
            ))}

          {tab === 'biens' && (
            <PropertyPortfolio
              userId={user?.id}
              buyer={buyer}
              canEdit={role === 'proprietaire'}
              favorites={favorites}
              onChanged={refresh}
            />
          )}

          {tab === 'dossier' && <OwnerKycPanel />}
        </div>
      </main>

      <div className="print:hidden">
        <SiteFooter />
      </div>
    </div>
  )
}
