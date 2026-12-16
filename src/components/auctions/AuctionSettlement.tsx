'use client'

import { CheckCircle, Coins, MediaImage } from 'iconoir-react'
import { encodeFunctionData, formatEther, zeroAddress, type Address } from 'viem'
import { getAuctionContract } from '@/utils/auctions/contracts'
import { canClaimNft, type AuctionDetails } from '@/utils/auctions/readAuctions'
import { useTransaction } from '@/utils/auctions/useTransaction'
import { sendContractTransaction } from '@/utils/auctions/wallet'
import { actionPanel, outlineButton, primaryButton } from '@/utils/styles'
import TransactionFeedback from './TransactionFeedback'

export default function AuctionSettlement({
  details,
  account,
  refresh,
}: {
  details: AuctionDetails
  account: Address
  refresh: () => void
}) {
  const { auction, claimable } = details
  const transaction = useTransaction({ account, scope: `lot:${auction.id}`, onConfirmed: refresh })
  const { blocked, busy, record, run } = transaction
  const canClaim = canClaimNft(auction, account)

  async function submit(action: 'finalize' | 'claimNft' | 'withdraw') {
    await run(async () => {
      const { address, abi } = getAuctionContract()
      const data =
        action === 'claimNft'
          ? encodeFunctionData({ abi, functionName: action, args: [auction.id, account] })
          : encodeFunctionData({ abi, functionName: action, args: [auction.id] })
      return sendContractTransaction(account, address, data)
    })
  }

  if (auction.finalized && !canClaim && !claimable && !record && !busy) {
    return <p className="text-[13px] text-muted">Nothing to claim or withdraw</p>
  }

  return (
    <div className={actionPanel}>
      {!auction.finalized && (
        <button
          className={`${primaryButton} min-h-46! w-full`}
          disabled={blocked}
          onClick={() => void submit('finalize')}
        >
          <CheckCircle width={18} height={18} aria-hidden />
          {busy === 'sending' ? 'Confirm in wallet' : 'Finalize auction'}
        </button>
      )}
      {canClaim && (
        <button
          className={`${primaryButton} min-h-46! w-full`}
          disabled={blocked}
          onClick={() => void submit('claimNft')}
        >
          <MediaImage width={18} height={18} aria-hidden />
          {auction.winner === zeroAddress ? 'Reclaim NFT' : 'Claim NFT'}
        </button>
      )}
      {auction.finalized && claimable > 0n && (
        <button
          className={`${outlineButton} min-h-46! w-full`}
          disabled={blocked}
          onClick={() => void submit('withdraw')}
        >
          <Coins className="shrink-0" width={18} height={18} aria-hidden />
          <span className="wrap-anywhere">Withdraw {formatEther(claimable)} ETH</span>
        </button>
      )}
      {busy === 'sending' && auction.finalized && (
        <p className="text-[13px] text-muted" role="status">
          Confirm in your wallet
        </p>
      )}
      <TransactionFeedback transaction={transaction} />
    </div>
  )
}
