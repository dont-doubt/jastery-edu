'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Address } from 'viem'
import { auctionChain } from '@/utils/auctions/contracts'
import {
  connectWallet,
  describeWalletError,
  getWalletClient,
  switchWalletNetwork,
} from '@/utils/auctions/wallet'
import { WalletContext } from '@/utils/auctions/walletContext'

export default function WalletProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<{ account?: Address; chainId?: number }>({})
  const [pending, setPending] = useState(false)
  const revision = useRef(0)

  const refreshWallet = useCallback(async () => {
    const request = ++revision.current
    try {
      const client = getWalletClient()
      const [accounts, chainId] = await Promise.all([client.getAddresses(), client.getChainId()])
      if (request === revision.current) setWallet({ account: accounts[0], chainId })
    } catch (error) {
      if (request === revision.current) setWallet({})
      throw error
    }
  }, [])

  useEffect(() => {
    const provider = window.ethereum
    if (!provider) return

    function readSilently() {
      void refreshWallet().catch(() => undefined)
    }

    function onDisconnect() {
      revision.current += 1
      setWallet({})
    }

    function onWalletChanged() {
      setWallet({})
      readSilently()
    }

    readSilently()
    provider.on('accountsChanged', onWalletChanged)
    provider.on('chainChanged', onWalletChanged)
    provider.on('disconnect', onDisconnect)
    return () => {
      revision.current += 1
      provider.removeListener('accountsChanged', onWalletChanged)
      provider.removeListener('chainChanged', onWalletChanged)
      provider.removeListener('disconnect', onDisconnect)
    }
  }, [refreshWallet])

  async function run(action: () => Promise<void>) {
    setPending(true)
    try {
      await action()
      await refreshWallet()
    } catch (cause) {
      return describeWalletError(cause)
    } finally {
      setPending(false)
    }
  }

  return (
    <WalletContext
      value={{
        account: wallet.account,
        correctNetwork: wallet.chainId === auctionChain.id,
        pending,
        connect: () => run(connectWallet),
        switchNetwork: () => run(switchWalletNetwork),
      }}
    >
      {children}
    </WalletContext>
  )
}
