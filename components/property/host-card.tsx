'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Popover } from '@base-ui/react/popover'
import { ChevronDown, Mail, MessageCircle, Phone, Send } from 'lucide-react'

import type { Listing } from '@/lib/properties'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/useAuthStore'

const CONTACT_EMAIL = 'contact@mbiyo-realestate.com'
const linkClass =
  'flex min-h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/30'

/** Contact du bien, posé sur la grande photo ; il s'ouvre sur les moyens de le joindre. */
export function HostCard({ listing, className }: { listing: Listing; className?: string }) {
  const { agent } = listing
  const userId = useAuthStore((state) => state.user?.id)
  const recipient = listing.agentId || listing.ownerId
  // Numéro de l'agent ou du propriétaire, sinon celui de l'agence s'il est configuré.
  const phone = agent.phone || process.env.NEXT_PUBLIC_CONTACT_PHONE

  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          'group flex cursor-pointer items-center gap-4 rounded-[28px] bg-card py-2.5 pr-5 pl-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-accent',
          className,
        )}
      >
        <Image src={agent.avatar} alt="" width={128} height={128} className="size-14 shrink-0 rounded-2xl object-cover sm:size-16" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-muted-foreground">Votre contact</span>
          <span className="block truncate text-base font-semibold text-foreground">{agent.name}</span>
        </span>
        <ChevronDown
          className="size-5 shrink-0 transition-transform duration-200 group-data-popup-open:rotate-180"
          aria-hidden="true"
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" align="start" sideOffset={8} collisionPadding={16} className="z-[1100]">
          <Popover.Popup className="w-(--anchor-width) min-w-72 rounded-3xl bg-popover p-3 shadow-[0_16px_48px_rgba(22,56,30,0.25)] ring-1 ring-border outline-none">
            <Popover.Title className="px-3 pt-2 font-semibold text-foreground">Joindre {agent.name}</Popover.Title>
            <Popover.Description className="px-3 pb-2 text-sm text-muted-foreground">
              {agent.role}, {agent.agency}
            </Popover.Description>
            {recipient && recipient !== userId && (
              <Link href={`/messages?bien=${listing.slug}`} className={linkClass}>
                <Send className="size-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                Écrire dans la messagerie
              </Link>
            )}
            {phone && (
              <>
                <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className={linkClass}>
                  <Phone className="size-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  Appeler le {phone}
                </a>
                <a
                  href={`https://wa.me/${phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  <MessageCircle className="size-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  Écrire sur WhatsApp
                </a>
              </>
            )}
            <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(listing.title)}`} className={linkClass}>
              <Mail className="size-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
              Envoyer un e-mail
            </a>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
