'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Building2 } from 'lucide-react'

import { cn, resolveImageUrl } from '@/lib/utils'

/** Photo d'annonce qui remplit son parent, avec un repli neutre si elle manque ou ne charge pas. */
export function ListingPhoto({
  src,
  alt,
  sizes,
  preload = false,
  className,
}: {
  src?: string
  alt: string
  sizes: string
  preload?: boolean
  className?: string
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!src || src.includes('placeholder') || failedSrc === src) {
    return (
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-secondary text-primary/40">
        <Building2 className="size-10" strokeWidth={1.25} aria-hidden="true" />
        <span className="text-xs font-medium">Photo à venir</span>
      </span>
    )
  }

  return (
    <Image
      src={resolveImageUrl(src)}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      onError={() => setFailedSrc(src)}
      className={cn('object-cover', className)}
    />
  )
}
