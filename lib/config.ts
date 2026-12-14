/** URL de l'API backend (ex. https://api.exemple.com/api/v1), définie via NEXT_PUBLIC_API_URL. */
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://backr.test/api/v1'

/** Origine du backend sans le suffixe /api/v1, utilisée pour les fichiers (images, documents). */
export const API_BASE_URL = API_URL.replace(/\/api\/v1\/?$/, '').replace(/\/api\/?$/, '')

/** Événement émis quand l'API répond 401 : la session locale doit être effacée. */
export const UNAUTHORIZED_EVENT = 'mbiyo:unauthorized'
