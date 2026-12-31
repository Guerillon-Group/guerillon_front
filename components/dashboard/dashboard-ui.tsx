'use client'

import { useId, useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { SelectMenu, type MenuOption } from '@/components/ui/select-menu'
import type { Tone } from '@/lib/dashboard'
import { cn } from '@/lib/utils'
import type { ApiErrorResponse } from '@/types/api.types'

export const panelClass = 'rounded-3xl bg-card p-5 shadow-[0_2px_16px_rgba(22,56,30,0.06)] sm:p-7'
export const primaryClass = 'h-11 gap-2 rounded-xl px-5 text-[15px] font-semibold'
export const quietClass = 'h-11 gap-2 rounded-xl bg-card px-4 text-[15px] font-semibold text-primary'

const fieldClass =
  'w-full rounded-xl border border-input bg-card px-4 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus-visible:ring-3 focus-visible:ring-ring/20'

export function apiMessage(error: unknown, fallback: string) {
  const parsed = error as ApiErrorResponse | undefined
  return Object.values(parsed?.errors ?? {}).flat()[0] || parsed?.message || fallback
}

export function StatusText({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap',
        tone === 'stopped' ? 'text-muted-foreground' : 'text-foreground',
      )}
    >
      <span
        className={cn(
          'size-2 shrink-0 rounded-full',
          tone === 'done' ? 'bg-primary' : tone === 'waiting' ? 'bg-accent' : 'border-[1.5px] border-muted-foreground',
        )}
        aria-hidden="true"
      />
      {children}
    </span>
  )
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-destructive/5 p-5 text-[15px] text-destructive">
      {message}
      <Button type="button" variant="outline" className={quietClass} onClick={onRetry}>
        Réessayer
      </Button>
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-2xl bg-primary/8 motion-reduce:animate-none', className)} aria-hidden="true" />
}

export function TextField({
  label,
  hint,
  multiline,
  ...props
}: { label: string; hint?: string; multiline?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-foreground">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={4}
          className={cn(fieldClass, 'resize-y py-3')}
          {...(props as unknown as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : (
        <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={cn(fieldClass, 'h-12')} {...props} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-[13px] text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}

export function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: MenuOption[]
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-sm font-semibold text-foreground" aria-hidden="true">
        {label}
      </span>
      <SelectMenu label={label} value={value} onChange={onChange} options={options} className={cn(fieldClass, 'h-12')} />
    </div>
  )
}

/** Fenêtre de saisie : elle reste ouverte et montre l'erreur si l'enregistrement échoue. */
export function FormDialog({
  title,
  description,
  submitLabel,
  pendingLabel,
  destructive,
  closeLabel = 'Annuler',
  onSubmit,
  onClose,
  children,
}: {
  title: string
  description?: string
  submitLabel: string
  pendingLabel: string
  destructive?: boolean
  closeLabel?: string
  onSubmit: () => Promise<unknown>
  onClose: () => void
  children?: React.ReactNode
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await onSubmit()
      onClose()
    } catch (err) {
      setError(apiMessage(err, 'L’enregistrement a échoué. Réessayez.'))
      setPending(false)
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open) => !open && !pending && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[1200] bg-primary/40 transition-opacity duration-200 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-[1200] flex max-h-[94dvh] flex-col overflow-hidden rounded-t-3xl bg-card shadow-[0_32px_96px_rgba(22,56,30,0.35)] transition-[opacity,translate] duration-200 outline-none data-starting-style:translate-y-4 data-starting-style:opacity-0 motion-reduce:transition-none sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[88dvh] sm:w-[min(600px,calc(100vw-3rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:data-starting-style:-translate-y-[calc(50%-1rem)]">
          <div className="flex items-start justify-between gap-4 px-5 pt-6 sm:px-8 sm:pt-7">
            <div>
              <Dialog.Title className="font-display text-2xl font-semibold tracking-[-0.02em] text-primary">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close
              aria-label="Fermer"
              disabled={pending}
              className="-mt-1 -mr-2 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-primary outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/30"
            >
              <X className="size-5" aria-hidden="true" />
            </Dialog.Close>
          </div>

          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-6 sm:px-8">
              {children}
              {error && (
                <p role="alert" className="rounded-xl bg-destructive/5 px-4 py-3 text-[15px] text-destructive">
                  {error}
                </p>
              )}
            </div>
            <div className="flex justify-end gap-3 border-t border-border px-5 py-4 sm:px-8">
              <Button type="button" variant="ghost" className="h-11 rounded-xl px-4 text-[15px]" disabled={pending} onClick={onClose}>
                {closeLabel}
              </Button>
              <Button
                type="submit"
                disabled={pending}
                className={cn(primaryClass, destructive && 'bg-destructive text-white hover:bg-destructive/90')}
              >
                {pending ? pendingLabel : submitLabel}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
