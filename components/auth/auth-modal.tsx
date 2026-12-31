'use client'

import { useEffect, useState } from 'react'
import { Check, ChevronLeft, X } from 'lucide-react'

import { ForgotPasswordForm, RegisterForm } from '@/components/auth/account-forms'
import { GoogleLoginButton, googleClientId } from '@/components/auth/google-login-button'
import { apiMessage, TextField } from '@/components/dashboard/dashboard-ui'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { useAuthMutations } from '@/mutations/useAuthMutations'
import { useAuthStore } from '@/stores/useAuthStore'

type Step = 'input' | 'otp' | 'register' | 'forgot' | 'success'

const CODE_LENGTH = 6
const RESEND_DELAY = 60

const titles: Record<Step, string> = {
  input: 'Se connecter ou s’inscrire',
  otp: 'Vérifier votre adresse',
  register: 'Créer un compte',
  forgot: 'Mot de passe oublié',
  success: 'Connexion réussie',
}

const submitClass = 'h-12 w-full rounded-xl text-base font-semibold'
const linkClass =
  'min-h-11 cursor-pointer rounded-lg text-[15px] font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-default disabled:font-normal disabled:text-muted-foreground disabled:no-underline'
const iconButtonClass =
  'flex size-11 cursor-pointer items-center justify-center rounded-xl text-foreground outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/30'

export type AuthModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AuthModal({ open, onOpenChange }: AuthModalProps) {
  const [step, setStep] = useState<Step>('input')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [usePassword, setUsePassword] = useState(false)
  const [code, setCode] = useState('')
  const [wait, setWait] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const { loading, loginMutation, verifyOtpMutation, resendOtpMutation, googleLoginMutation } = useAuthMutations()
  const user = useAuthStore((state) => state.user)

  useEffect(() => {
    if (wait === 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  const goTo = (next: Step) => {
    setErrorMessage(null)
    setNotice(null)
    setStep(next)
  }
  const back = () => goTo('input')

  const finish = () => {
    setStep('success')
    setTimeout(() => {
      onOpenChange(false)
      setStep('input')
    }, 1500)
  }

  // Échange du jeton Google contre une session MBIYO
  const handleGoogleToken = async (token: string) => {
    try {
      await googleLoginMutation(token)
      finish()
    } catch {
      setErrorMessage('La connexion avec Google a échoué. Réessayez ou utilisez votre adresse e-mail.')
    }
  }

  const sendCode = async () => {
    setErrorMessage(null)
    try {
      await resendOtpMutation({ email: email.trim() })
      setCode('')
      setWait(RESEND_DELAY)
      setStep('otp')
    } catch (err) {
      setErrorMessage(apiMessage(err, 'Le code n’a pas pu être envoyé. Réessayez.'))
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!usePassword) return sendCode()
    setErrorMessage(null)
    try {
      await loginMutation({ email: email.trim(), password })
      finish()
    } catch (err) {
      setErrorMessage(apiMessage(err, 'La connexion a échoué. Vérifiez votre adresse et votre mot de passe.'))
    }
  }

  const handleVerifyOtp = async (event: React.FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)
    try {
      await verifyOtpMutation({ email: email.trim(), code })
      finish()
    } catch (err) {
      setCode('')
      setErrorMessage(apiMessage(err, 'Ce code n’est pas valable ou a expiré.'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden rounded-3xl bg-card p-0 shadow-[0_32px_96px_rgba(22,56,30,0.35)] sm:max-w-[480px]"
      >
        <div className="grid h-16 shrink-0 grid-cols-[2.75rem_1fr_2.75rem] items-center border-b border-border px-3">
          {step === 'input' || step === 'success' ? (
            <span />
          ) : (
            <button type="button" aria-label="Retour" onClick={back} className={iconButtonClass}>
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
          )}
          <DialogTitle className="text-center text-base font-semibold text-foreground">{titles[step]}</DialogTitle>
          <DialogClose aria-label="Fermer" className={iconButtonClass}>
            <X className="size-5" aria-hidden="true" />
          </DialogClose>
        </div>

        <div className="min-h-0 overflow-y-auto px-5 py-7 sm:px-10 sm:py-8">
          {(step === 'input' || step === 'otp') && errorMessage && (
            <p role="alert" className="mb-5 rounded-xl bg-destructive/5 px-4 py-3 text-[15px] text-destructive">
              {errorMessage}
            </p>
          )}

          {step === 'register' && <RegisterForm onSuccess={finish} onBack={back} />}

          {step === 'forgot' && (
            <ForgotPasswordForm
              initialEmail={email}
              onBack={back}
              onDone={() => {
                setPassword('')
                setUsePassword(true)
                setErrorMessage(null)
                setNotice('Mot de passe modifié. Vous pouvez vous connecter.')
                setStep('input')
              }}
            />
          )}

          {step === 'input' && (
            <>
              <p className="text-center font-display text-2xl font-semibold tracking-tight text-foreground">Bienvenue chez MBIYO</p>
              <DialogDescription className="mt-1.5 text-center text-[15px] text-muted-foreground">
                {usePassword ? 'Connectez-vous avec votre mot de passe.' : 'Recevez un code par e-mail, sans mot de passe.'}
              </DialogDescription>
              {notice && (
                <p role="status" className="mt-5 rounded-xl bg-secondary px-4 py-3 text-[15px] text-primary">
                  {notice}
                </p>
              )}

              <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
                <TextField
                  label="Adresse e-mail"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="vous@exemple.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                {usePassword && (
                  <TextField
                    label="Mot de passe"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                )}
                <Button type="submit" disabled={loading || !email.trim()} className={submitClass}>
                  {loading ? 'Un instant…' : usePassword ? 'Se connecter' : 'Recevoir un code'}
                </Button>
              </form>

              <div className="mt-2 flex flex-wrap justify-between gap-x-4">
                <button
                  type="button"
                  onClick={() => {
                    setUsePassword(!usePassword)
                    setPassword('')
                    setErrorMessage(null)
                  }}
                  className={linkClass}
                >
                  {usePassword ? 'Recevoir plutôt un code' : 'Utiliser un mot de passe'}
                </button>
                {usePassword && (
                  <button type="button" onClick={() => goTo('forgot')} className={linkClass}>
                    Mot de passe oublié
                  </button>
                )}
              </div>

              {googleClientId && (
                <>
                  <p className="my-4 flex items-center gap-4 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                    ou
                  </p>
                  <GoogleLoginButton disabled={loading} onToken={handleGoogleToken} onError={setErrorMessage} />
                </>
              )}

              <p className="mt-6 border-t border-border pt-4 text-center text-[15px] text-muted-foreground">
                Pas encore de compte ?{' '}
                <button type="button" onClick={() => goTo('register')} className={linkClass}>
                  Créer un compte
                </button>
              </p>
            </>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp}>
              <label htmlFor="code-connexion" className="block text-center text-[15px] text-muted-foreground">
                Saisissez le code à six chiffres envoyé à <strong className="block font-semibold text-foreground">{email.trim()}</strong>
              </label>
              <CodeInput id="code-connexion" value={code} onChange={setCode} />
              <Button type="submit" disabled={loading || code.length < CODE_LENGTH} className={submitClass}>
                {loading ? 'Vérification…' : 'Valider le code'}
              </Button>
              <p className="mt-4 text-center text-[15px] text-muted-foreground">
                Rien reçu ? Regardez dans vos courriers indésirables.
              </p>
              <div className="flex flex-wrap justify-center gap-x-6">
                <button type="button" disabled={wait > 0 || loading} onClick={sendCode} className={linkClass}>
                  {wait > 0 ? `Renvoyer dans ${wait} s` : 'Renvoyer un code'}
                </button>
                <button type="button" onClick={back} className={linkClass}>
                  Changer d’adresse
                </button>
              </div>
            </form>
          )}

          {step === 'success' && (
            <div role="status" className="flex flex-col items-center py-6 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-primary text-accent">
                <Check className="size-7" aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-2xl font-semibold tracking-tight">
                {user?.name ? `Bonjour ${user.name}` : 'Vous êtes connecté'}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Un seul champ sous six cases : coller le code ou le remplir automatiquement fonctionne. */
function CodeInput({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="group relative mx-auto my-6 w-fit">
      <div className="flex gap-2" aria-hidden="true">
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <span
            key={i}
            className={cn(
              'flex h-14 w-11 items-center justify-center rounded-xl border text-xl font-semibold text-foreground sm:w-12',
              i < value.length ? 'border-primary' : 'border-input',
              i === Math.min(value.length, CODE_LENGTH - 1) && 'group-focus-within:border-primary group-focus-within:ring-3 group-focus-within:ring-ring/25',
            )}
          >
            {value[i]}
          </span>
        ))}
      </div>
      <input
        id={id}
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-none"
      />
    </div>
  )
}
