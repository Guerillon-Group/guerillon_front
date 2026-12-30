import Image from 'next/image'
import Link from 'next/link'
import { BadgeCheck, FileCheck2, Handshake } from 'lucide-react'

import { BrowseTabs } from '@/components/home/browse-tabs'
import { CityGroupSection } from '@/components/home/city-group-section'
import { HeroSearch } from '@/components/home/hero-search'
import { Reveal } from '@/components/reveal'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const trust = [
  {
    icon: FileCheck2,
    title: 'Logements vérifiés',
    body: 'Photos et informations essentielles sont contrôlées avant la mise en ligne.',
  },
  {
    icon: BadgeCheck,
    title: 'Réservation sereine',
    body: 'Choisissez vos dates, consultez le montant et envoyez votre demande.',
  },
  {
    icon: Handshake,
    title: 'Un interlocuteur dédié',
    body: 'Échangez avec un agent avant, pendant et après votre installation.',
  },
]

const propertyTypes = [
  { type: 'Villa', label: 'Villas', image: '/images/villa-piscine.png', className: 'lg:col-span-3' },
  { type: 'Appartement', label: 'Appartements', image: '/images/salon-interieur.png', className: 'lg:col-span-3' },
  { type: 'Maison', label: 'Maisons', image: '/images/cuisine-moderne.png', className: 'lg:col-span-2' },
  { type: 'Bureau', label: 'Bureaux', image: '/images/bureau-gombe.png', className: 'lg:col-span-2' },
  { type: 'Terrain', label: 'Terrains', image: '/images/terrain-bukavu.png', className: 'lg:col-span-2' },
]

const sectionTitle =
  'font-display text-[28px] leading-tight font-semibold tracking-tight text-balance text-foreground md:text-[40px]'

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main>
        <section>
          <div className="relative flex h-[430px] items-center justify-center overflow-hidden rounded-b-[32px] px-4 pb-20 text-center text-white md:h-[540px] md:pb-24">
            <Image
              src="/images/villa-piscine.png"
              alt=""
              fill
              preload
              sizes="100vw"
              className="object-cover object-[50%_65%]"
            />
            <span aria-hidden="true" className="absolute inset-0 bg-primary/50" />
            <div className="relative max-w-3xl">
              <h1 className="font-display text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-[56px]">
                Votre prochain <span className="whitespace-nowrap">chez-vous</span> commence ici
              </h1>
              <p className="mt-4 text-lg font-medium text-balance text-white/95 md:text-2xl">
                Appartements, villas et terrains à louer ou à acheter en RDC.
              </p>
            </div>
          </div>

          <div className="relative z-10 mx-auto -mt-[72px] w-full max-w-[1146px] px-4 md:-mt-20">
            <HeroSearch />
          </div>
        </section>

        <BrowseTabs />

        <CityGroupSection />

        <section id="confiance" className="mx-auto w-full max-w-[1280px] scroll-mt-20 px-4 pt-16 md:px-6 md:pt-24">
          <h2 className={cn(sectionTitle, 'text-center')}>Louer et acheter en confiance</h2>
          <div className="relative mt-10">
            <TrustPath className="left-[22%]" />
            <TrustPath className="left-[56%]" />
            <ul className="grid gap-10 md:grid-cols-3 md:gap-16">
              {trust.map((item, index) => (
                <Reveal as="li" key={item.title} delay={index * 100} className="flex flex-col items-center text-center">
                  <span className="flex size-[100px] items-center justify-center rounded-3xl bg-secondary text-primary">
                    <item.icon className="size-12" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <h3 className="mt-6 text-xl font-semibold text-foreground md:text-2xl">{item.title}</h3>
                  <p className="mt-2 max-w-[280px] text-base text-muted-foreground">{item.body}</p>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1280px] px-4 pt-16 md:px-6 md:pt-24">
          <h2 className={sectionTitle}>Quel bien cherchez-vous ?</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {propertyTypes.map((item) => (
              <li key={item.type} className={item.className}>
                <Link
                  href={`/carte?type=${item.type}`}
                  className="group relative block h-[180px] overflow-hidden rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:h-[248px]"
                >
                  <Image
                    src={item.image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/10 to-transparent" />
                  <h3 className="absolute top-5 left-6 text-2xl font-semibold text-white md:text-[28px]">{item.label}</h3>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16 -mb-20 bg-secondary py-14 md:mt-24 md:py-20">
          <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
            <div className="relative flex min-h-[420px] items-center overflow-hidden rounded-3xl border-8 border-primary/15 p-6 md:min-h-[520px] md:p-20">
              <Image src="/images/maison-lac-kivu.png" alt="" fill sizes="100vw" className="object-cover object-[50%_70%]" />
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-primary/90 via-primary/60 to-transparent" />
              <div className="relative max-w-lg text-white">
                <h2 className="font-display text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-[56px]">
                  Vous avez un bien à louer ou à vendre ?
                </h2>
                <p className="mt-5 text-lg font-medium text-white/90">
                  Publiez votre annonce avec ses photos et suivez vos demandes depuis votre tableau de bord.
                </p>
                <Link
                  href="/publier"
                  className={cn(buttonVariants(), 'mt-8 h-14 rounded-xl bg-accent px-6 text-lg text-accent-foreground [a]:hover:bg-accent/90')}
                >
                  Publier une annonce
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}

/** Trait pointillé qui relie deux étapes, sur grand écran seulement. */
function TrustPath({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 340 84"
      fill="none"
      className={cn('absolute top-2 hidden w-[22%] text-accent lg:block', className)}
    >
      <path d="M4 78C70 90 118 62 168 36S276 -4 336 8" stroke="currentColor" strokeWidth="2" strokeDasharray="5 6" />
      <circle cx="4" cy="78" r="4" fill="currentColor" />
      <circle cx="336" cy="8" r="4" fill="currentColor" />
    </svg>
  )
}
