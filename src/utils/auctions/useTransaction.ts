'use client'

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react'
import type { Address, Hash, TransactionReceipt } from 'viem'
import { auctionAddress, auctionChain, publicClient } from './contracts'
import { isTransactionMissing } from './transactionLookup'
import {
  listingAfterReceipt,
  parseTransactionRecord,
  type ListingDraft,
  type TransactionRecord,
} from './transactionRecord'
import { checkContractTransaction, describeWalletError } from './wallet'

type Broadcast = { hash: Hash; listing?: ListingDraft }
type Result = { status: 'confirmed' | 'reverted' | 'failed'; message?: string }

const transactionEvent = 'jastery:transactions'
const fallbackRecords = new Map<string, string | null>()
type Operation = 'sending' | 'checking'
const operations = new Map<string, Operation>()

function setOperation(key: string, operation?: Operation) {
  if (operation) operations.set(key, operation)
  else operations.delete(key)
  window.dispatchEvent(new Event(transactionEvent))
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(transactionEvent, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(transactionEvent, onChange)
  }
}

function read(key: string) {
  if (fallbackRecords.has(key)) return fallbackRecords.get(key) ?? null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, record: TransactionRecord | null) {
  const value = record ? JSON.stringify(record) : null
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
    fallbackRecords.delete(key)
  } catch {
    fallbackRecords.set(key, value)
  }
  window.dispatchEvent(new Event(transactionEvent))
}

export function useTransaction({
  account,
  scope,
  onConfirmed,
}: {
  account: Address
  scope: string
  onConfirmed?: (receipt: TransactionReceipt) => void
}) {
  const rpc = auctionChain.rpcUrls.default.http[0]
  const key = `jastery:tx:v1:${auctionChain.id}:${rpc}:${auctionAddress}:${account.toLowerCase()}:${scope}`
  const stored = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  )
  const record = parseTransactionRecord(stored)
  const activeKey = useRef<string>(null)
  const busy = useSyncExternalStore(
    subscribe,
    () => operations.get(key),
    () => undefined,
  )
  const [result, setResult] = useState<Result>()
  const [missingHash, setMissingHash] = useState<Hash>()

  useEffect(() => {
    activeKey.current = key
    return () => {
      activeKey.current = null
    }
  }, [key])

  async function check(broadcast: Broadcast, timeout: number) {
    if (activeKey.current === key) setMissingHash(undefined)
    const outcome = await checkContractTransaction(broadcast.hash, timeout).catch(() => null)
    if (!outcome) {
      const missing = await isTransactionMissing(publicClient, broadcast.hash)
      if (missing && activeKey.current === key) setMissingHash(broadcast.hash)
      return
    }

    const current = parseTransactionRecord(read(key))
    if (current?.status !== 'broadcast' || current.hash !== broadcast.hash) return
    const confirmed = !outcome.replaced && outcome.receipt.status === 'success'
    const listing = listingAfterReceipt({ status: 'broadcast', ...broadcast }, confirmed)
    write(key, listing)

    if (!confirmed) {
      if (activeKey.current === key) {
        setResult({
          status: 'reverted',
          message: outcome.replaced
            ? 'The wallet cancelled or replaced this transaction.'
            : 'The transaction was mined but reverted.',
        })
      }
      return
    }

    if (!listing && activeKey.current === key) {
      setResult({ status: 'confirmed' })
      onConfirmed?.(outcome.receipt)
    }
  }

  async function run(action: () => Promise<Broadcast>, continuing = false) {
    const current = parseTransactionRecord(read(key))
    if (operations.has(key) || current?.status === 'broadcast') return
    if ((current?.status === 'ready') !== continuing) return
    setOperation(key, 'sending')
    setResult(undefined)
    try {
      const broadcast = await action()
      setOperation(key, 'checking')
      write(key, { status: 'broadcast', ...broadcast })
      await check(broadcast, 45_000)
    } catch (cause) {
      if (activeKey.current === key) {
        setResult({ status: 'failed', message: describeWalletError(cause) })
      }
    } finally {
      setOperation(key)
    }
  }

  async function recheck(action: 'check' | 'stop' = 'check') {
    const current = parseTransactionRecord(read(key))
    if (operations.has(key) || current?.status !== 'broadcast') return
    setOperation(key, 'checking')
    try {
      if (action === 'stop' && current.hash === missingHash) {
        setMissingHash(undefined)
        const missing = await isTransactionMissing(publicClient, current.hash)
        const latest = parseTransactionRecord(read(key))
        if (latest?.status !== 'broadcast' || latest.hash !== current.hash) return
        if (missing) {
          write(key, null)
          return
        }
      }
      await check(current, 8_000)
    } finally {
      setOperation(key)
    }
  }

  const pendingHash = record?.status === 'broadcast' ? record.hash : undefined
  const resumeTracking = useEffectEvent(() => void recheck())

  useEffect(() => {
    if (pendingHash) resumeTracking()
  }, [key, pendingHash])

  function discardListing() {
    if (!operations.has(key) && parseTransactionRecord(read(key))?.status === 'ready') {
      write(key, null)
      setResult(undefined)
    }
  }

  return {
    busy,
    result,
    record,
    canStopTracking: record?.status === 'broadcast' && record.hash === missingHash,
    blocked: !!busy || !!record,
    run,
    recheck,
    discardListing,
    dismissError: () => setResult((current) => (current?.message ? undefined : current)),
  }
}
