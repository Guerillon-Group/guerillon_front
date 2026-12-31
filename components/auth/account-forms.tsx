'use client'

import { useState } from 'react'

import { apiMessage, TextField } from '@/components/dashboard/dashboard-ui'
import { Button } from '@/components/ui/button'
import { useAuthMutations } from '@/mutations/useAuthMutations'
import { forgotPasswordSchema, registerSchema, resetPasswordSchema } from '@/zod.schema/auth.schema'

const submitClass = 'h-12 w-full rounded-xl text-base font-semibold'
const linkClass =
  'min-h-11 cursor-pointer rounded-lg text-center text-[15px] font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30'

function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-xl bg-destructive/5 px-4 py-3 text-[15px] text-destructive">
      {message}
    </p>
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
      <FormError message={message} />
      <TextField
        required label="Nom complet" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      <TextField
        required
        label="Adresse e-mail"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <TextField
        required
        label="Mot de passe (8 caractères minimum)"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <TextField
        required
        label="Confirmer le mot de passe"
        type="password"
        autoComplete="new-password"
        value={confirmation}
        onChange={(e) => setConfirmation(e.target.value)}
      />
      <Button type="submit" disabled={loading} className={submitClass}>
        {loading ? 'Création…' : 'Créer mon compte'}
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
        <p className="text-[15px] text-muted-foreground">
          {codeSent
            ? `Si un compte existe pour ${email.trim()}, un code vient d’y être envoyé.`
            : 'Nous vous enverrons un code par e-mail.'}
        </p>
      </div>
      <FormError message={message} />
      {!codeSent ? (
        <TextField
        required
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      ) : (
        <>
          <TextField
        required
            label="Code reçu"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <TextField
        required
            label="Nouveau mot de passe (8 caractères minimum)"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <TextField
        required
            label="Confirmer le mot de passe"
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
        </>
      )}
      <Button type="submit" disabled={loading} className={submitClass}>
        {loading ? 'Un instant…' : codeSent ? 'Changer le mot de passe' : 'Recevoir le code'}
      </Button>
      <button type="button" onClick={onBack} className={linkClass}>
        Retour à la connexion
      </button>
    </form>
  )
}
