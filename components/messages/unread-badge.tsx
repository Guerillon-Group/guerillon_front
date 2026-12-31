'use client'

import { cn } from '@/lib/utils'
import { selectUnread, useMessageStore } from '@/stores/useMessageStore'

export function UnreadBadge({ className }: { className?: string }) {
  const unread = useMessageStore(selectUnread)
  if (unread === 0) return null
  return (
    <span
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-accent-foreground tabular-nums',
        className,
      )}
    >
      {unread > 99 ? '99+' : unread}
      <span className="sr-only"> non lus</span>
    </span>
  )
}
