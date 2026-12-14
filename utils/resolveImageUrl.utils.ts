import { API_BASE_URL } from '@/lib/config'

export function resolveImageUrl(url?: string | null): string {
  if (!url) return '/placeholder.svg'
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url
  }
  const cleanUrl = url.startsWith('/') ? url : `/${url}`
  return `${API_BASE_URL}${cleanUrl}`
}
