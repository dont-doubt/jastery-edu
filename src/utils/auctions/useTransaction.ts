'use client'

import { useState } from 'react'
import type { Hash } from 'viem'
import { checkContractTransaction, describeWalletError } from './wallet'

export function useTransaction(onConfirmed: () => void) {
  const [busy, setBusy] = useState<'sending' | 'checking'>()
  const [error, setError] = useState<string>()

  async function run(send: () => Promise<{ hash: Hash }>) {
    if (busy) return
    setBusy('sending')
    setError(undefined)
    try {
      const { hash } = await send()
      setBusy('checking')
      const result = await checkContractTransaction(hash, 45000)
      if (!result) throw new Error('Still waiting for confirmation')
      if (result.replaced || result.receipt.status !== 'success')
        throw new Error('Transaction failed')
      onConfirmed()
    } catch (cause) {
      setError(describeWalletError(cause))
    } finally {
      setBusy(undefined)
    }
  }

  return { busy, blocked: !!busy, error, run, dismissError: () => setError(undefined) }
}
