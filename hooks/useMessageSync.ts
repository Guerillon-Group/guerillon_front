import { useEffect } from 'react'

import { useMessageStore } from '@/stores/useMessageStore'

/** L'API n'a pas de temps réel : on relit régulièrement, seulement quand l'onglet est visible. */
export function useMessageSync(userId: string | undefined, seconds: number) {
  useEffect(() => {
    const store = useMessageStore.getState()
    if (!userId) {
      if (store.userId) store.reset()
      return
    }
    const refresh = () => {
      const { sync, syncedAt, userId: loaded } = useMessageStore.getState()
      const recent = loaded === userId && Date.now() - syncedAt < seconds * 900
      if (document.visibilityState === 'visible' && !recent) void sync(userId)
    }
    refresh()
    const timer = setInterval(refresh, seconds * 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [userId, seconds])
}
