'use client'

import { useEffect, useState } from 'react'
import { AuctionNotFoundError } from './readAuctions'

type QueryResult<T> = {
  load: () => Promise<T>
  data?: T
  error?: string
  missing?: boolean
}

export function useAuctionQuery<T>(
  load: () => Promise<T>,
  enabled: boolean,
  intervalMs: number | ((data: T) => number) = 3200,
) {
  const [result, setResult] = useState<QueryResult<T>>()
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!enabled) return
    let active = true
    let timeout: ReturnType<typeof setTimeout> | undefined

    async function read() {
      try {
        const data = await load()
        if (!active) return
        setResult({ load, data })
        timeout = setTimeout(read, typeof intervalMs === 'function' ? intervalMs(data) : intervalMs)
      } catch (cause) {
        if (!active) return
        if (cause instanceof AuctionNotFoundError) {
          setResult({ load, missing: true })
          return
        }
        setResult((previous) => {
          const data = previous?.load === load ? previous.data : undefined
          const error =
            data === undefined
              ? 'Could not load auction data. Check that Anvil is running.'
              : 'Could not refresh. The data below may be out of date.'
          return { load, data, error }
        })
        timeout = setTimeout(read, 3000)
      }
    }

    void read()
    return () => {
      active = false
      clearTimeout(timeout)
    }
  }, [enabled, intervalMs, load, revision])

  return {
    ...(enabled && result?.load === load ? result : undefined),
    refresh: () => {
      setResult((previous) => (previous?.error ? { ...previous, error: undefined } : previous))
      setRevision((value) => value + 1)
    },
  }
}
