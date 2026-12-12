'use client'

import { Wallet } from 'iconoir-react'
import { MorphIcon } from 'morphicons/react'
import { useEffect, useState } from 'react'
import ErrorNotice from '@/components/ErrorNotice'
import { formatAddress } from '@/utils/auctions/auctionDisplay'
import { useWallet } from '@/utils/auctions/walletContext'
import { clockIcon, networkIcon, walletIcon } from '@/utils/morphIcons'
import { buttonBase, outlineButton, primaryButton } from '@/utils/styles'

export default function WalletButton({
  showAddress = false,
  connectLabel = 'Connect wallet',
  primary = false,
}: {
  showAddress?: boolean
  connectLabel?: string
  primary?: boolean
}) {
  const { account, correctNetwork, connect, switchNetwork, pending } = useWallet()
  const [error, setError] = useState<string>()

  useEffect(() => {
    setError(undefined)
  }, [account, correctNetwork])

  async function requestWallet() {
    setError(undefined)
    const message = await (account ? switchNetwork() : connect())
    setError(message)
  }

  if (account && correctNetwork) {
    return (
      showAddress && (
        <span
          className={`${buttonBase} border border-transparent bg-accent-wash whitespace-nowrap lining-nums tabular-nums`}
          aria-label={`Connected wallet ${account.toLowerCase()}`}
        >
          <Wallet width={17} height={17} aria-hidden />
          {formatAddress(account)}
        </span>
      )
    )
  }

  return (
    <div className="relative grid gap-10">
      <button
        className={primary ? `${primaryButton} h-46 w-full` : `${outlineButton} justify-self-start`}
        disabled={pending}
        onClick={() => void requestWallet()}
        type="button"
      >
        <MorphIcon
          icon={pending ? clockIcon : account ? networkIcon : walletIcon}
          size={17}
          strokeWidth={1.6}
          reducedMotion="user"
        />
        {account ? 'Switch to Jastery Local' : connectLabel}
      </button>
      {error && !pending && (
        <ErrorNotice message={error} floating={showAddress} onDismiss={() => setError(undefined)} />
      )}
    </div>
  )
}
