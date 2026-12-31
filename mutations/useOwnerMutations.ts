import { useCallback, useState } from 'react'
import { ownerService } from '../services/owner.service'
import { useAuthStore } from '../stores/useAuthStore'
import {
  CreateOwnerBankAccountPayload,
  CreateOwnerDocumentPayload,
  CreateOwnerProfilePayload,
  CreateOwnerRequestPayload,
  OwnerBankAccount,
  OwnerDocument,
  OwnerProfile,
  OwnerRequest,
} from '../types/owner.types'
import { parseApiError } from '../utils/error.utils'
import { ApiErrorResponse } from '../types/api.types'

/** Extrait une liste, paginée ou non, en ne gardant que les éléments de l'utilisateur connecté. */
function ownItems<T extends object>(data: unknown, key: string, userId?: string): T[] {
  const list = Array.isArray(data) ? data : ((data as { data?: unknown })?.data ?? [data])
  return (Array.isArray(list) ? list : []).filter((item) => item && userId && item[key] === userId)
}

export function useOwnerMutations() {
  const userId = useAuthStore((state) => state.user?.id)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ApiErrorResponse | null>(null)

  const [profile, setProfile] = useState<OwnerProfile | null>(null)
  const [documents, setDocuments] = useState<OwnerDocument[]>([])
  const [bankAccounts, setBankAccounts] = useState<OwnerBankAccount[]>([])
  const [requests, setRequests] = useState<OwnerRequest[]>([])
  const [loaded, setLoaded] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  // --- Chargement des données ---
  const fetchOwnerOverview = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setLoadFailed(false)
    setError(null)
    try {
      const [profRes, docsRes, banksRes, reqsRes] = await Promise.allSettled([
        ownerService.getOwnerProfile(),
        ownerService.getOwnerDocuments(),
        ownerService.getOwnerBankAccounts(),
        ownerService.getOwnerRequests(),
      ])

      if (profRes.status === 'fulfilled') setProfile(ownItems<OwnerProfile>(profRes.value.data, 'user_id', userId)[0] ?? null)
      if (docsRes.status === 'fulfilled') setDocuments(ownItems<OwnerDocument>(docsRes.value.data, 'owner_id', userId))
      if (banksRes.status === 'fulfilled') setBankAccounts(ownItems<OwnerBankAccount>(banksRes.value.data, 'owner_id', userId))
      if (reqsRes.status === 'fulfilled') setRequests(ownItems<OwnerRequest>(reqsRes.value.data, 'owner_id', userId))
      setLoadFailed([profRes, docsRes, banksRes, reqsRes].some((res) => res.status === 'rejected'))
      setLoaded(true)
    } catch (err) {
      setError(parseApiError(err))
    } finally {
      setLoading(false)
    }
  }, [userId])

  // --- Sauvegarder / Mettre à jour le profil KYC ---
  const saveOwnerProfile = async (payload: CreateOwnerProfilePayload) => {
    setLoading(true)
    setError(null)
    try {
      let res
      if (profile?.id) {
        res = await ownerService.updateOwnerProfile(profile.id, payload)
      } else {
        res = await ownerService.createOwnerProfile({ ...payload, user_id: userId })
      }
      if (res.data) {
        setProfile(res.data)
      }
      return res
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed)
      throw parsed
    } finally {
      setLoading(false)
    }
  }

  // --- Envoyer un document ---
  const uploadDocument = async (payload: CreateOwnerDocumentPayload) => {
    setLoading(true)
    setError(null)
    try {
      const res = await ownerService.uploadOwnerDocument(payload)
      if (res.data) {
        setDocuments((prev) => [res.data, ...prev])
      }
      return res
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed)
      throw parsed
    } finally {
      setLoading(false)
    }
  }

  // --- Supprimer un document ---
  const deleteDocument = async (id: string) => {
    setLoading(true)
    setError(null)
    try {
      await ownerService.deleteOwnerDocument(id)
      setDocuments((prev) => prev.filter((d) => d.id !== id))
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed)
      throw parsed
    } finally {
      setLoading(false)
    }
  }

  // --- Ajouter un compte bancaire ---
  const addBankAccount = async (payload: CreateOwnerBankAccountPayload) => {
    setLoading(true)
    setError(null)
    try {
      const res = await ownerService.createOwnerBankAccount({ ...payload, owner_id: userId })
      if (res.data) {
        setBankAccounts((prev) => [res.data, ...prev])
      }
      return res
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed)
      throw parsed
    } finally {
      setLoading(false)
    }
  }

  // --- Supprimer un compte bancaire ---
  const deleteBankAccount = async (id: string) => {
    setLoading(true)
    setError(null)
    try {
      await ownerService.deleteOwnerBankAccount(id)
      setBankAccounts((prev) => prev.filter((b) => b.id !== id))
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed)
      throw parsed
    } finally {
      setLoading(false)
    }
  }

  // --- Soumettre une demande de mandat / vérification ---
  const createRequest = async (payload: CreateOwnerRequestPayload) => {
    setLoading(true)
    setError(null)
    try {
      const res = await ownerService.createOwnerRequest({ ...payload, owner_id: userId })
      if (res.data) {
        setRequests((prev) => [res.data, ...prev])
      }
      return res
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed)
      throw parsed
    } finally {
      setLoading(false)
    }
  }

  return {
    loading,
    loaded,
    loadFailed,
    error,
    profile,
    documents,
    bankAccounts,
    requests,
    fetchOwnerOverview,
    saveOwnerProfile,
    uploadDocument,
    deleteDocument,
    addBankAccount,
    deleteBankAccount,
    createRequest,
  }
}
