'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Building2, CircleHelp, Heart, LayoutDashboard, LogIn, LogOut, Map as MapIcon, Menu, MessageCircle, Plus, User } from 'lucide-react'

import { AuthModal } from '@/components/auth/auth-modal'
import { CreateAgencyModal } from '@/components/agency/create-agency-modal'
import { MobileBottomNav } from '@/components/mobile-bottom-nav'
import { Brand } from '@/components/brand'
import { UnreadBadge } from '@/components/messages/unread-badge'
import { useMessageSync } from '@/hooks/useMessageSync'
import { cn, resolveImageUrl } from '@/lib/utils'
import { useAuthStore } from '@/stores/useAuthStore'

const nav = [
  { href: '/', label: 'Accueil' },
  { href: '/carte', label: 'Explorer la carte' },
  { href: '/messages', label: 'Messages', requiresAuth: true },
  { href: '/tableau-de-bord', label: 'Tableau de bord', requiresAuth: true },
]

const menuItemClass =
  'flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none'

export function SiteHeader() {
  const pathname = usePathname()
  const menuRef = useRef<HTMLDivElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [agencyOpen, setAgencyOpen] = useState(false)

  const [mounted, setMounted] = useState(false)
  const { user, isAuthenticated, isInitialized, initializeAuth, logout } = useAuthStore()
  const signedIn = mounted && isAuthenticated
  useMessageSync(signedIn ? user?.id : undefined, pathname === '/messages' ? 8 : 60)

  useEffect(() => {
    setMounted(true)
    if (!isInitialized) {
      initializeAuth()
    }
  }, [isInitialized, initializeAuth])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuRef.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const openAuth = () => {
    setMenuOpen(false)
    setAuthOpen(true)
  }

  // Masquer les liens nécessitant une connexion si l'utilisateur n'est pas connecté
  const visibleNav = nav.filter((item) => !item.requiresAuth || signedIn)
  const publishClass =
    'hidden h-11 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:inline-flex'

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-card">
        <div className="mx-auto grid h-16 w-full max-w-[1280px] grid-cols-[1fr_auto] items-center gap-4 px-4 md:h-20 md:grid-cols-[1fr_auto_1fr] md:px-6">
          <Brand className="justify-self-start" />

          <nav aria-label="Navigation principale" className="hidden items-center md:flex">
            {visibleNav.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'rounded-full px-4 py-2.5 text-[15px] whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                    active
                      ? 'font-semibold text-primary'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                  )}
                >
                  {item.label}
                  {item.href === '/messages' && <UnreadBadge className="ml-2" />}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-1 justify-self-end">
            {/* Publier une annonce : redirige si connecté, ouvre la connexion sinon */}
            {signedIn ? (
              <Link href="/publier" className={publishClass}>
                Publier une annonce
              </Link>
            ) : (
              <button type="button" onClick={openAuth} className={publishClass}>
                Publier une annonce
              </button>
            )}

            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-label="Menu du compte"
                aria-expanded={menuOpen}
                aria-controls="menu-compte"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex h-12 items-center gap-3 rounded-full border border-input bg-card pr-1.5 pl-3.5 transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Menu className="size-4" aria-hidden="true" />
                <span className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  {signedIn && user?.avatar ? (
                    <Image
                      src={resolveImageUrl(user.avatar)}
                      alt=""
                      width={72}
                      height={72}
                      className="size-full object-cover"
                    />
                  ) : signedIn ? (
                    (user?.name || 'M').trim().charAt(0).toUpperCase()
                  ) : (
                    <User className="size-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {menuOpen && (
                <div
                  id="menu-compte"
                  className="absolute top-full right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-border bg-card py-2 shadow-[0_10px_30px_rgba(22,56,30,0.16)]"
                >
                  {signedIn ? (
                    <>
                      <p className="truncate px-4 pt-2 pb-3 text-sm font-semibold text-foreground">
                        {user?.name || 'Mon espace'}
                      </p>
                      <Link href="/tableau-de-bord" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                        <LayoutDashboard className="size-4" aria-hidden="true" />
                        Tableau de bord
                      </Link>
                      <Link href="/messages" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                        <MessageCircle className="size-4" aria-hidden="true" />
                        Messages
                        <UnreadBadge className="ml-auto" />
                      </Link>
                      <Link href="/publier" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                        <Plus className="size-4" aria-hidden="true" />
                        Publier une annonce
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false)
                          setAgencyOpen(true)
                        }}
                        className={menuItemClass}
                      >
                        <Building2 className="size-4" aria-hidden="true" />
                        Créer une agence
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={openAuth} className={cn(menuItemClass, 'font-semibold')}>
                      <LogIn className="size-4" aria-hidden="true" />
                      Se connecter ou s’inscrire
                    </button>
                  )}
                  <Link href="/carte" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                    <MapIcon className="size-4" aria-hidden="true" />
                    Explorer la carte
                  </Link>
                  <Link href="/favoris" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                    <Heart className="size-4" aria-hidden="true" />
                    Mes favoris
                  </Link>
                  <Link href="/aide" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                    <CircleHelp className="size-4" aria-hidden="true" />
                    Aide
                  </Link>
                  {signedIn && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        logout()
                      }}
                      className={cn(menuItemClass, 'mt-2 border-t border-border')}
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      Se déconnecter
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <MobileBottomNav onOpenAuth={() => setAuthOpen(true)} />
      <AuthModal open={authOpen} onOpenChange={setAuthOpen} />
      <CreateAgencyModal open={agencyOpen} onOpenChange={setAgencyOpen} />
    </>
  )
}
