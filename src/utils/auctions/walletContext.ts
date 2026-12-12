'use client'

import { createContext, use } from 'react'
import type { Address } from 'viem'

export type WalletState = {
  account?: Address
  correctNetwork: boolean
  pending: boolean
  connect: () => Promise<string | undefined>
  switchNetwork: () => Promise<string | undefined>
}

export const WalletContext = createContext<WalletState | null>(null)

export function useWallet() {
  const wallet = use(WalletContext)
  if (!wallet) throw new Error('WalletProvider is missing.')
  return wallet
}
