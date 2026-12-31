'use client'

import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

export const outlineClass =
  'inline-flex h-11 cursor-pointer items-center rounded-xl border border-primary bg-card px-4 text-[15px] font-semibold text-primary outline-none transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/30'

/** Texte replié : le bouton n'apparaît que si une partie est réellement masquée. */
export function ClampedText({
  text,
  className,
  clampClass,
  buttonClass,
}: {
  text: string
  className?: string
  clampClass: string
  buttonClass?: string
}) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || open) return
    const observer = new ResizeObserver(() => setOverflows(el.scrollHeight > el.clientHeight + 1))
    observer.observe(el)
    return () => observer.disconnect()
  }, [open, text])

  return (
    <>
      <p ref={ref} className={cn('whitespace-pre-line', className, !open && clampClass)}>
        {text}
      </p>
      {overflows && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={buttonClass}>
          {open ? 'Réduire' : 'Lire la suite'}
        </button>
      )}
    </>
  )
}
