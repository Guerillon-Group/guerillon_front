'use client'

import { useState } from 'react'

import { placeName, propertyStatus } from '@/lib/dashboard'
import { propertyService } from '@/services/property.service'
import type { Property } from '@/types/property.types'
import { parseApiError } from '@/utils/error.utils'
import { FormDialog, SelectField, TextField } from './dashboard-ui'

const statusOptions = [
  { value: 'published', label: 'En ligne', hint: 'Visible par tous' },
  { value: 'draft', label: 'Hors ligne', hint: 'Visible de vous seul' },
  { value: 'archived', label: 'Archivé', hint: 'Retiré de la vente ou de la location' },
]

export function EditPropertyModal({
  property,
  onClose,
  onSaved,
}: {
  property: Property & { area?: number | string }
  onClose: () => void
  onSaved: () => void
}) {
  const initialStatus = propertyStatus[property.status]?.value ?? 'published'
  const [form, setForm] = useState({
    title: property.title || '',
    price: String(Number(property.price) || ''),
    transaction: property.transaction_type === 'rent' || property.transaction_type === 'Louer' ? 'rent' : 'sale',
    status: initialStatus,
    address: property.address || '',
    bedrooms: String(property.bedrooms ?? ''),
    bathrooms: String(property.bathrooms ?? ''),
    area: String(Number(property.surface_area || property.area) || ''),
    description: property.description || '',
  })

  const set = (key: keyof typeof form) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }))
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => set(key)(event.target.value),
  })

  const save = async () => {
    try {
      const res = await propertyService.updateProperty(property.id, {
        title: form.title.trim(),
        price: Number(form.price),
        transaction_type: form.transaction,
        status: form.status,
        address: form.address.trim(),
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        // Champ vidé : on laisse la surface connue de l'API telle quelle.
        ...(form.area && { area: Number(form.area) }),
        description: form.description,
      })
      if (!res.success) throw new Error(res.message || 'L’annonce n’a pas pu être modifiée.')
    } catch (err) {
      throw parseApiError(err)
    }
    onSaved()
  }

  const city = placeName(property.city)
  const current = propertyStatus[property.status]
  const statuses = statusOptions.some((option) => option.value === initialStatus)
    ? statusOptions
    : [{ value: initialStatus, label: current.label, hint: 'Statut actuel' }, ...statusOptions]

  return (
    <FormDialog title="Modifier l’annonce" submitLabel="Enregistrer" pendingLabel="Enregistrement…" onSubmit={save} onClose={onClose}>
      <SelectField label="Visibilité" value={form.status} onChange={set('status')} options={statuses} />
      <TextField label="Titre" required maxLength={255} {...bind('title')} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Type d’offre"
          value={form.transaction}
          onChange={set('transaction')}
          options={[
            { value: 'rent', label: 'À louer' },
            { value: 'sale', label: 'À vendre' },
          ]}
        />
        <TextField
          label={form.transaction === 'rent' ? 'Loyer par mois, en $' : 'Prix, en $'}
          type="number"
          min={0}
          step="any"
          required
          {...bind('price')}
        />
      </div>
      <TextField label="Adresse ou point de repère" hint={city ? `Ville : ${city}` : undefined} {...bind('address')} />
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
        <TextField label="Chambres" type="number" min={0} {...bind('bedrooms')} />
        <TextField label="Salles de bain" type="number" min={0} {...bind('bathrooms')} />
        <TextField label="Surface, en m²" type="number" min={0} step="any" {...bind('area')} />
      </div>
      <TextField label="Description" multiline {...bind('description')} />
    </FormDialog>
  )
}
