'use client'

import { useEffect, useState } from 'react'
import { FileText, Landmark, Plus, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { Tone } from '@/lib/dashboard'
import { useOwnerMutations } from '@/mutations/useOwnerMutations'
import { FormDialog, LoadError, SelectField, Skeleton, StatusText, TextField, panelClass, quietClass } from './dashboard-ui'

const documentTypes = [
  { value: 'title_deed', label: 'Titre foncier', hint: 'Ou certificat d’enregistrement' },
  { value: 'id_card', label: 'Pièce d’identité', hint: 'Carte d’identité ou passeport' },
  { value: 'tax_certificate', label: 'Attestation fiscale', hint: 'Ou quittance' },
  { value: 'power_of_attorney', label: 'Procuration', hint: 'Ou mandat notarié' },
]

const requestTypes = [
  { value: 'mandate', label: 'Mandat exclusif', hint: 'Confier la gestion d’un bien à MBIYO' },
  { value: 'verification', label: 'Vérification d’un titre', hint: 'Contrôle au cadastre' },
  { value: 'withdrawal', label: 'Relevé ou virement', hint: 'Loyers et ventes' },
  { value: 'support', label: 'Aide juridique', hint: 'Notaire et contrats' },
]

const documentStatus: Record<string, [string, Tone]> = {
  pending: ['En examen', 'waiting'],
  approved: ['Accepté', 'done'],
  rejected: ['Refusé', 'stopped'],
}

const requestStatus: Record<string, [string, Tone]> = {
  pending: ['En attente', 'waiting'],
  in_progress: ['En cours', 'waiting'],
  resolved: ['Traitée', 'done'],
  closed: ['Clôturée', 'stopped'],
}

const labelOf = (options: { value: string; label: string }[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value

type OwnerApi = ReturnType<typeof useOwnerMutations>
type Removal = { title: string; description: string; run: () => Promise<unknown> }

export function OwnerKycPanel() {
  const api = useOwnerMutations()
  const { profile, documents, bankAccounts, requests, loaded, loadFailed, fetchOwnerOverview } = api
  const [open, setOpen] = useState<'identity' | 'document' | 'bank' | 'request' | null>(null)
  const [removal, setRemoval] = useState<Removal | null>(null)

  useEffect(() => {
    void fetchOwnerOverview()
  }, [fetchOwnerOverview])

  if (loadFailed) return <LoadError message="Votre dossier n’a pas pu être chargé en entier." onRetry={fetchOwnerOverview} />
  if (!loaded) {
    return (
      <div className="flex flex-col gap-6">
        <span className="sr-only" role="status">
          Chargement du dossier
        </span>
        <Skeleton className="h-40 rounded-3xl" />
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    )
  }

  const missing = [
    !profile?.id_card_number && 'votre identité',
    documents.length === 0 && 'un justificatif',
    bankAccounts.length === 0 && 'un compte bancaire',
  ].filter(Boolean) as string[]

  const heading =
    profile?.status === 'verified'
      ? 'Votre dossier est vérifié.'
      : profile?.status === 'rejected'
        ? 'Votre dossier est à corriger.'
        : missing.length > 0
          ? 'Votre dossier est incomplet.'
          : 'Votre dossier est en cours d’examen.'

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8">
        <h2 className="font-display text-[clamp(1.5rem,1.2rem+1.2vw,2.125rem)] leading-tight font-semibold tracking-[-0.03em]">
          {heading}
        </h2>
        <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-white/85">
          {missing.length > 0
            ? `Il manque ${new Intl.ListFormat('fr').format(missing)}. Ces éléments servent à verser vos revenus et à rassurer vos acquéreurs.`
            : 'Il sert à verser vos revenus et à rassurer vos acquéreurs.'}
        </p>
      </section>

      <div className={`${panelClass} divide-y divide-border`}>
        <Section
          title="Identité"
          action={profile ? 'Modifier' : 'Renseigner'}
          onAction={() => setOpen('identity')}
          empty={!profile && 'Votre pièce d’identité, votre numéro d’impôt et votre adresse.'}
        >
          {profile && (
            <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {[
                ['Carte d’identité ou passeport', profile.id_card_number],
                ['Numéro d’impôt', profile.tax_number],
                ['Adresse', profile.address],
                ['Société', profile.company_name],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-[15px] font-medium break-words text-foreground">{value || 'Non renseigné'}</dd>
                </div>
              ))}
            </dl>
          )}
        </Section>

        <Section
          title="Justificatifs"
          action="Ajouter"
          onAction={() => setOpen('document')}
          empty={documents.length === 0 && 'Titre foncier, pièce d’identité, attestation fiscale ou procuration.'}
        >
          <ul className="flex flex-col gap-4">
            {documents.map((doc) => {
              const [status, tone] = documentStatus[doc.status] ?? documentStatus.pending
              return (
                <Row
                  key={doc.id}
                  icon={FileText}
                  title={doc.name}
                  detail={labelOf(documentTypes, doc.document_type)}
                  status={<StatusText tone={tone}>{status}</StatusText>}
                  onRemove={() =>
                    setRemoval({
                      title: 'Supprimer ce document ?',
                      description: `« ${doc.name} » sera retiré de votre dossier.`,
                      run: () => api.deleteDocument(doc.id),
                    })
                  }
                />
              )
            })}
          </ul>
        </Section>

        <Section
          title="Compte bancaire"
          action="Ajouter"
          onAction={() => setOpen('bank')}
          empty={bankAccounts.length === 0 && 'Le compte sur lequel vos loyers et vos ventes seront versés.'}
        >
          <ul className="flex flex-col gap-4">
            {bankAccounts.map((account) => (
              <Row
                key={account.id}
                icon={Landmark}
                title={account.bank_name}
                detail={`${account.account_name}, compte finissant par ${account.account_number.slice(-4)}`}
                status={account.is_primary && <StatusText tone="done">Principal</StatusText>}
                onRemove={() =>
                  setRemoval({
                    title: 'Supprimer ce compte ?',
                    description: `Vos revenus ne pourront plus être versés sur ce compte ${account.bank_name}.`,
                    run: () => api.deleteBankAccount(account.id),
                  })
                }
              />
            ))}
          </ul>
        </Section>
      </div>

      <section className={panelClass}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-primary">Mes demandes</h3>
            <p className="mt-1 text-[15px] text-muted-foreground">Mandat, vérification de titre, virement ou aide juridique.</p>
          </div>
          <Button type="button" variant="outline" className={quietClass} onClick={() => setOpen('request')}>
            <Plus className="size-4" aria-hidden="true" />
            Faire une demande
          </Button>
        </div>
        {requests.length > 0 && (
          <ul className="mt-4 divide-y divide-border">
            {requests.map((request) => {
              const [status, tone] = requestStatus[request.status] ?? requestStatus.pending
              return (
                <li key={request.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-foreground">{request.subject}</p>
                    <p className="text-sm text-muted-foreground">{labelOf(requestTypes, request.type)}</p>
                    <p className="mt-1.5 max-w-[65ch] text-[15px] leading-relaxed text-foreground/80">{request.message}</p>
                  </div>
                  <StatusText tone={tone}>{status}</StatusText>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {open === 'identity' && <IdentityForm api={api} onClose={() => setOpen(null)} />}
      {open === 'document' && <DocumentForm api={api} onClose={() => setOpen(null)} />}
      {open === 'bank' && <BankForm api={api} onClose={() => setOpen(null)} />}
      {open === 'request' && <RequestForm api={api} onClose={() => setOpen(null)} />}
      {removal && (
        <FormDialog
          title={removal.title}
          submitLabel="Supprimer"
          pendingLabel="Suppression…"
          destructive
          onSubmit={removal.run}
          onClose={() => setRemoval(null)}
        >
          <p className="text-[15px] leading-relaxed text-foreground">{removal.description}</p>
        </FormDialog>
      )}
    </div>
  )
}

function Section({
  title,
  action,
  onAction,
  empty,
  children,
}: {
  title: string
  action: string
  onAction: () => void
  empty: string | false
  children: React.ReactNode
}) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-4 py-6 first:pt-0 last:pb-0 md:grid-cols-[170px_minmax(0,1fr)_auto]">
      <h3 className="self-center font-display text-lg font-semibold text-primary md:self-start md:pt-2">{title}</h3>
      <div className="order-last col-span-2 min-w-0 md:order-none md:col-span-1 md:pt-2.5">
        {empty ? <p className="text-[15px] leading-relaxed text-muted-foreground">{empty}</p> : children}
      </div>
      <Button type="button" variant="outline" className={quietClass} aria-label={`${action} : ${title}`} onClick={onAction}>
        {action}
      </Button>
    </section>
  )
}

function Row({
  icon: Icon,
  title,
  detail,
  status,
  onRemove,
}: {
  icon: typeof FileText
  title: string
  detail: string
  status?: React.ReactNode
  onRemove: () => void
}) {
  return (
    <li className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
        <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-foreground">{title}</p>
          <p className="text-sm text-muted-foreground">{detail}</p>
        </div>
        {status}
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Supprimer ${title}`}
        className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-destructive/5 hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        <Trash2 className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </li>
  )
}

type FormProps = { api: OwnerApi; onClose: () => void }

/** Champs texte d'un formulaire, reliés à un même état. */
function useFields<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState(initial)
  const bind = (key: keyof T) => ({
    value: values[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => setValues((prev) => ({ ...prev, [key]: event.target.value })),
  })
  return [values, bind] as const
}

function IdentityForm({ api, onClose }: FormProps) {
  const [values, bind] = useFields({
    id_card_number: api.profile?.id_card_number || '',
    tax_number: api.profile?.tax_number || '',
    address: api.profile?.address || '',
    company_name: api.profile?.company_name || '',
  })
  return (
    <FormDialog
      title="Votre identité"
      submitLabel="Enregistrer"
      pendingLabel="Enregistrement…"
      onSubmit={() => api.saveOwnerProfile(values)}
      onClose={onClose}
    >
      <TextField label="Numéro de carte d’identité ou de passeport" {...bind('id_card_number')} />
      <TextField label="Numéro d’impôt" {...bind('tax_number')} />
      <TextField label="Adresse" placeholder="Av. Karisimbi, Goma" {...bind('address')} />
      <TextField label="Société (facultatif)" {...bind('company_name')} />
    </FormDialog>
  )
}

function DocumentForm({ api, onClose }: FormProps) {
  const [type, setType] = useState('title_deed')
  const [file, setFile] = useState<File | null>(null)
  const [values, bind] = useFields({ name: '' })
  return (
    <FormDialog
      title="Ajouter un justificatif"
      submitLabel="Envoyer"
      pendingLabel="Envoi…"
      onSubmit={async () => {
        if (!file) throw { message: 'Choisissez un fichier.' }
        await api.uploadDocument({ document_type: type, name: values.name.trim() || file.name, file })
      }}
      onClose={onClose}
    >
      <SelectField label="Type de document" value={type} onChange={setType} options={documentTypes} />
      <TextField
        label="Fichier"
        hint="PDF ou image, 10 Mo au maximum."
        type="file"
        required
        accept="image/*,application/pdf"
        className="w-full cursor-pointer rounded-xl border border-dashed border-primary/30 bg-secondary p-3 text-[15px] outline-none file:mr-4 file:h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary file:px-4 file:font-semibold file:text-primary-foreground focus-visible:ring-3 focus-visible:ring-ring/20"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <TextField label="Nom du document (facultatif)" placeholder="Titre foncier, parcelle 480 à Himbi" {...bind('name')} />
    </FormDialog>
  )
}

function BankForm({ api, onClose }: FormProps) {
  const [values, bind] = useFields({ bank_name: '', account_name: '', account_number: '', swift_code: '' })
  return (
    <FormDialog
      title="Ajouter un compte bancaire"
      description="Vos loyers et vos ventes seront versés sur ce compte."
      submitLabel="Ajouter"
      pendingLabel="Ajout…"
      onSubmit={() => api.addBankAccount({ ...values, is_primary: api.bankAccounts.length === 0 })}
      onClose={onClose}
    >
      <TextField label="Banque" placeholder="Rawbank, Equity BCDC, TMB" required {...bind('bank_name')} />
      <TextField label="Titulaire du compte" required {...bind('account_name')} />
      <TextField label="Numéro de compte ou IBAN" required autoComplete="off" {...bind('account_number')} />
      <TextField label="Code SWIFT (facultatif)" {...bind('swift_code')} />
    </FormDialog>
  )
}

function RequestForm({ api, onClose }: FormProps) {
  const [type, setType] = useState('mandate')
  const [values, bind] = useFields({ subject: '', message: '' })
  return (
    <FormDialog
      title="Faire une demande"
      description="Notre équipe vous répond, et vous suivez l’avancement ici."
      submitLabel="Envoyer"
      pendingLabel="Envoi…"
      onSubmit={() => api.createRequest({ type, ...values })}
      onClose={onClose}
    >
      <SelectField label="Type de demande" value={type} onChange={setType} options={requestTypes} />
      <TextField label="Sujet" placeholder="Mandat de vente, villa à Kyeshero" required {...bind('subject')} />
      <TextField label="Message" multiline required placeholder="Le bien concerné et vos disponibilités" {...bind('message')} />
    </FormDialog>
  )
}
