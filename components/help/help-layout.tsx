import { Mail, Phone } from 'lucide-react'

import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

const EMAIL = 'contact@mbiyo-realestate.com'
const linkClass =
  'inline-flex h-12 items-center gap-2 rounded-xl px-5 text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-accent'

export function HelpLayout({ children }: { children: React.ReactNode }) {
  const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-8 md:px-6 md:pt-12">
        {children}
        <section className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight">Vous n’avez pas trouvé ?</h2>
            <p className="mt-1.5 text-base text-white/85">Écrivez-nous en précisant l’annonce ou le code de réservation.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`mailto:${EMAIL}`} className={`${linkClass} bg-accent text-accent-foreground hover:bg-accent/90`}>
              <Mail className="size-5" aria-hidden="true" />
              Nous écrire
            </a>
            {phone && (
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className={`${linkClass} border border-white/40 hover:bg-white/10`}>
                <Phone className="size-5" aria-hidden="true" />
                {phone}
              </a>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
