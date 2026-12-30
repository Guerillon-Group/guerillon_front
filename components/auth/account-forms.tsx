'use client'

import { useId, useState } from 'react'
import { AlertCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useAuthMutations } from '@/mutations/useAuthMutations'
import type { ApiErrorResponse } from '@/types/api.types'
import { forgotPasswordSchema, registerSchema, resetPasswordSchema } from '@/zod.schema/auth.schema'

const inputClass =
  'w-full rounded-2xl border border-border/80 bg-white px-4 py-2.5 text-sm font-medium text-foreground outline-none transition-all focus:border-[#16381e] focus:ring-2 focus:ring-[#16381e]/15'
const submitClass = 'h-11 w-full rounded-2xl bg-[#16381e] text-sm font-bold text-white hover:bg-[#16381e]/90'
const linkClass = 'text-center text-xs font-semibold text-muted-foreground underline hover:text-foreground'

/** Première erreur de champ renvoyée par l'API, sinon son message général. */
function apiMessage(error: unknown, fallback: string) {
  const parsed = error as ApiErrorResponse | undefined
  return Object.values(parsed?.errors ?? {}).flat()[0] || parsed?.message || fallback
}

function FormInput({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-foreground">
        {label}
      </label>
      <input id={id} required className={inputClass} {...props} />
    </div>
  )
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-600"
    >
      <AlertCircle className="size-4 shrink-0" />
      <span>{message}</span>
    </div>
  )
}

export function RegisterForm({ onSuccess, onBack }: { onSuccess: () => void; onBack: () => void }) {
  const { loading, registerMutation } = useAuthMutations()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    const values = { name: name.trim(), email: email.trim(), password, password_confirmation: confirmation }
    const parsed = registerSchema.safeParse(values)
    if (!parsed.success) {
      setMessage(parsed.error.issues[0].message)
      return
    }
    try {
      await registerMutation(values)
      onSuccess()
    } catch (error) {
      setMessage(apiMessage(error, 'Le compte n’a pas pu être créé.'))
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <h3 className="font-display text-lg font-bold text-[#16381e]">Créer un compte</h3>
      <FormError message={message} />
      <FormInput label="Nom complet" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      <FormInput
        label="Adresse e-mail"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <FormInput
        label="Mot de passe (8 caractères minimum)"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <FormInput
        label="Confirmer le mot de passe"
        type="password"
        autoComplete="new-password"
        value={confirmation}
        onChange={(e) => setConfirmation(e.target.value)}
      />
      <Button type="submit" disabled={loading} className={submitClass}>
        {loading ? 'Création...' : 'Créer mon compte'}
      </Button>
      <button type="button" onClick={onBack} className={linkClass}>
        J’ai déjà un compte
      </button>
    </form>
  )
}

/** Demande du code par e-mail, puis choix du nouveau mot de passe. */
export function ForgotPasswordForm({
  initialEmail,
  onDone,
  onBack,
}: {
  initialEmail: string
  onDone: () => void
  onBack: () => void
}) {
  const { loading, forgotPasswordMutation, resetPasswordMutation } = useAuthMutations()
  const [codeSent, setCodeSent] = useState(false)
  const [email, setEmail] = useState(initialEmail)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    const address = email.trim()

    if (!codeSent) {
      const parsed = forgotPasswordSchema.safeParse({ email: address })
      if (!parsed.success) {
        setMessage(parsed.error.issues[0].message)
        return
      }
      try {
        await forgotPasswordMutation({ email: address })
        setCodeSent(true)
      } catch (error) {
        setMessage(apiMessage(error, 'Le code n’a pas pu être envoyé.'))
      }
      return
    }

    const values = { email: address, code: code.trim(), password, password_confirmation: confirmation }
    const parsed = resetPasswordSchema.safeParse(values)
    if (!values.code || !parsed.success) {
      setMessage(parsed.error?.issues[0].message ?? 'Saisissez le code reçu par e-mail.')
      return
    }
    try {
      await resetPasswordMutation(values)
      onDone()
    } catch (error) {
      setMessage(apiMessage(error, 'Le mot de passe n’a pas pu être modifié.'))
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div>
        <h3 className="font-display text-lg font-bold text-[#16381e]">Mot de passe oublié</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {codeSent
            ? `Si un compte existe pour ${email.trim()}, un code vient d’y être envoyé.`
            : 'Nous vous enverrons un code par e-mail.'}
        </p>
      </div>
      <FormError message={message} />
      {!codeSent ? (
        <FormInput
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      ) : (
        <>
          <FormInput
            label="Code reçu"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <FormInput
            label="Nouveau mot de passe (8 caractères minimum)"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <FormInput
            label="Confirmer le mot de passe"
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
        </>
      )}
      <Button type="submit" disabled={loading} className={submitClass}>
        {loading ? 'Traitement...' : codeSent ? 'Changer le mot de passe' : 'Recevoir le code'}
      </Button>
      <button type="button" onClick={onBack} className={linkClass}>
        Retour à la connexion
      </button>
    </form>
  )
}
