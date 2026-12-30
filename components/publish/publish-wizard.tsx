'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, Loader2, PartyPopper } from 'lucide-react'

import { emptyDraft, stepErrors, steps, type Draft } from '@/components/publish/draft'
import { StepAddress } from '@/components/publish/step-address'
import { StepDetails } from '@/components/publish/step-details'
import { StepPhotos } from '@/components/publish/step-photos'
import { StepReview } from '@/components/publish/step-review'
import { StepType } from '@/components/publish/step-type'
import { usePropertyMutations } from '@/mutations/usePropertyMutations'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { propertyService } from '@/services/property.service'
import { useAuthStore } from '@/stores/useAuthStore'
import { parseApiError } from '@/utils/error.utils'

export function PublishWizard() {
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [showErrors, setShowErrors] = useState(false)
  const [state, setState] = useState<'editing' | 'sending' | 'sent'>('editing')

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [missingFeatures, setMissingFeatures] = useState<string[]>([])
  const userId = useAuthStore((s) => s.user?.id)
  // Après un échec partiel, un nouvel essai reprend l'annonce déjà créée au lieu d'en créer une seconde.
  const createdId = useRef<string | null>(null)
  const uploadedPhotos = useRef(new Set<string>())

  const update = useCallback((patch: Partial<Draft>) => {
    setDraft((previous) => ({ ...previous, ...patch }))
  }, [])

  const errors = useMemo(() => stepErrors(draft, step), [draft, step])
  const last = step === steps.length - 1

  const { createProperty, uploadImages, loading: isSubmitting } = usePropertyMutations()

  async function next() {
    if (errors.length > 0) {
      setShowErrors(true)
      return
    }
    setShowErrors(false)
    if (last) {
      setState('sending')
      setSubmitError(null)
      try {
        // L'API attend les identifiants de son catalogue d'équipements.
        const catalog = draft.features.length > 0 ? (await propertyService.getFeatures()).data : []
        const known = catalog.filter((f) => draft.features.includes(f.name))
        setMissingFeatures(draft.features.filter((name) => !known.some((f) => f.name === name)))

        const payload = {
          owner_id: userId,
          feature_ids: known.map((f) => f.id),
          contact_name: draft.contactName.trim(),
          contact_phone: draft.contactPhone.trim(),
          title: draft.title || `Propriété à ${draft.city}`,
          description: draft.description,
          property_type_id: draft.property_type_id,
          property_category_id: draft.property_category_id,
          transaction_type: draft.status === 'À vendre' ? 'sale' : 'rent',
          price: Number(draft.price) || 0,
          currency: draft.currency || 'USD',
          currency_id: draft.currency_id,
          surface_area: Number(draft.surface) || undefined,
          area: Number(draft.surface) || undefined,
          bedrooms: Number(draft.beds) || undefined,
          bathrooms: Number(draft.baths) || undefined,
          living_rooms: Number(draft.living_rooms) || undefined,
          kitchens: Number(draft.kitchens) || undefined,
          garages: Number(draft.garages) || undefined,
          country_id: draft.country_id,
          province_id: draft.province_id,
          city_id: draft.city_id,
          address: draft.address || draft.district || draft.city,
          city: draft.city,
          district: draft.district,
          neighborhood: draft.district,
          postal_code: draft.postal_code || undefined,
          latitude: draft.lat,
          longitude: draft.lng,
          status: 'available',
        }

        if (createdId.current) {
          await propertyService.updateProperty(createdId.current, payload)
        } else {
          const created = await createProperty(payload)
          if (!created?.id) throw new Error('L’annonce créée ne contient pas d’identifiant.')
          createdId.current = created.id
        }

        const remaining = draft.photos.filter((p) => p.file && !uploadedPhotos.current.has(p.id))
        if (remaining.length > 0) {
          await uploadImages(createdId.current, remaining.map((p) => p.file as File), {
            firstIsCover: uploadedPhotos.current.size === 0,
            onUploaded: (index) => uploadedPhotos.current.add(remaining[index].id),
          })
        }

        setState('sent')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } catch (err) {
        const message = parseApiError(err).message
        setSubmitError(
          createdId.current
            ? `L’annonce est créée, mais l’envoi n’est pas terminé (${message}). Réessayez pour le compléter.`
            : message || 'L’annonce n’a pas pu être publiée.',
        )
        setState('editing')
      }
      return
    }
    setStep((s) => s + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function back() {
    setShowErrors(false)
    setStep((s) => Math.max(0, s - 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (state === 'sent') {
    return <Sent draft={draft} missingFeatures={missingFeatures} onRestart={() => {
      createdId.current = null
      uploadedPhotos.current.clear()
      setDraft(emptyDraft)
      setStep(0)
      setState('editing')
    }} />
  }

  return (
    <div className="flex flex-col">
      <ProgressHeader step={step} onGoTo={(target) => target < step && setStep(target)} />

      <div className="mx-auto w-full max-w-[880px] px-4 py-10 md:px-6 md:py-14">
        {step === 0 && <StepType draft={draft} update={update} />}
        {step === 1 && <StepAddress draft={draft} update={update} />}
        {step === 2 && <StepDetails draft={draft} update={update} />}
        {step === 3 && <StepPhotos draft={draft} update={update} />}
        {step === 4 && <StepReview draft={draft} update={update} errors={showErrors ? errors : []} />}

        {submitError && (
          <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive font-semibold">
            {submitError}
          </div>
        )}

        {showErrors && errors.length > 0 && step !== 4 && (
          <ul className="mt-8 flex flex-col gap-1.5 rounded-2xl border border-destructive/20 bg-destructive/5 p-4">
            {errors.map((error) => (
              <li key={error} className="text-sm text-destructive">
                {error}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="sticky bottom-0 z-40 border-t border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[880px] items-center gap-3 px-4 py-4 md:px-6">
          {step > 0 ? (
            <Button variant="outline" onClick={back} className="h-11 gap-1.5 rounded-full px-5">
              <ArrowLeft className="size-4" />
              Retour
            </Button>
          ) : (
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href="/" />}
              className="h-11 gap-1.5 rounded-full px-5 text-muted-foreground"
            >
              <ArrowLeft className="size-4" />
              Annuler
            </Button>
          )}

          <p className="ml-auto hidden text-sm text-muted-foreground sm:block">
            Étape {step + 1} sur {steps.length} — {steps[step]}
          </p>

          <Button
            onClick={next}
            disabled={state === 'sending'}
            className={cn('h-11 gap-1.5 rounded-full px-6', step === 0 && 'ml-auto sm:ml-0')}
          >
            {state === 'sending' ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Publication…
              </>
            ) : last ? (
              <>
                <Check className="size-4" />
                Publier l’annonce
              </>
            ) : (
              <>
                Suivant
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

function ProgressHeader({ step, onGoTo }: { step: number; onGoTo: (target: number) => void }) {
  const progress = ((step + 1) / steps.length) * 100

  return (
    <div className="sticky top-16 z-40 md:top-20 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto w-full max-w-[880px] px-4 pt-8 pb-4 md:px-6">
        <div className="flex items-end justify-between gap-4">
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-foreground md:text-3xl">
            Publier une annonce
          </h1>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground tabular-nums">
            {step + 1} / {steps.length}
          </span>
        </div>

        <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-foreground transition-[width] duration-500 ease-out"
            style={{ width: `${progress}%` }}
            role="progressbar"
            aria-valuenow={step + 1}
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-label="Progression du formulaire"
          />
        </div>

        <ol className="hide-scrollbar mt-3 flex items-center gap-5 overflow-x-auto pb-1">
          {steps.map((label, index) => (
            <li key={label} className="shrink-0">
              <button
                type="button"
                onClick={() => onGoTo(index)}
                disabled={index >= step}
                aria-current={index === step ? 'step' : undefined}
                className={cn(
                  'text-xs transition-colors duration-200 md:text-sm',
                  index === step
                    ? 'font-semibold text-foreground'
                    : index < step
                      ? 'text-muted-foreground hover:text-foreground'
                      : 'text-muted-foreground/50',
                )}
              >
                {label}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

function Sent({
  draft,
  missingFeatures,
  onRestart,
}: {
  draft: Draft
  missingFeatures: string[]
  onRestart: () => void
}) {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col items-center px-4 py-24 text-center md:px-6">
      <span className="flex size-14 items-center justify-center rounded-full bg-foreground text-background">
        <PartyPopper className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-6 font-display text-3xl font-semibold tracking-[-0.02em] text-foreground text-balance">
        Votre annonce est en ligne
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">{draft.title}</span> à {draft.district || draft.city} est
        désormais visible. La vérification du titre foncier est lancée : vous recevrez le badge « Vérifié » sous 48 h.
      </p>
      {missingFeatures.length > 0 && (
        <p className="mt-3 text-sm text-destructive">
          Équipements non enregistrés, car absents du catalogue : {missingFeatures.join(', ')}.
        </p>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button nativeButton={false} render={<Link href="/carte" />} className="h-11 rounded-full px-6">
          Voir sur la carte
        </Button>
        <Button variant="outline" onClick={onRestart} className="h-11 rounded-full px-6">
          Publier un autre bien
        </Button>
      </div>
    </div>
  )
}
