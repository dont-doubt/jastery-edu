'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { textButton } from '@/utils/styles'

export default function Loading({
  label,
  onRetry,
  children,
}: {
  label: string
  onRetry: () => void
  children?: ReactNode
}) {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    if (slow) return
    const timer = setTimeout(() => setSlow(true), 3000)
    return () => clearTimeout(timer)
  }, [slow])

  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      {slow && (
        <div className="flex flex-wrap items-center gap-x-12 pb-12 text-[14px] text-muted">
          Waiting for the local network.
          <button
            type="button"
            className={textButton}
            onClick={() => {
              setSlow(false)
              onRetry()
            }}
          >
            Retry
          </button>
        </div>
      )}
      {children ?? (
        <div className="grid place-items-center py-24">
          <span className="size-20 rounded-full border-2 border-line border-t-accent-ink motion-safe:animate-spin" />
        </div>
      )}
    </div>
  )
}
