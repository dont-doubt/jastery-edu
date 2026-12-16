'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { encodeFunctionData, formatEther, isAddressEqual, type Address } from 'viem'
import { collectionAbi, getAuctionContract, publicClient } from '@/utils/auctions/contracts'
import type { readOwnedNfts } from '@/utils/auctions/readAuctions'
import { useTransaction } from '@/utils/auctions/useTransaction'
import { checkContractTransaction, sendContractTransaction } from '@/utils/auctions/wallet'
import { amountField, auctionNote, emptyPanel, fieldLabel, primaryButton } from '@/utils/styles'
import AuctionArtwork from './AuctionArtwork'
import TransactionFeedback from './TransactionFeedback'

function WindowInput({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string
  value: string
  disabled: boolean
  onChange: (value: string) => void
}) {
  return (
    <label className={fieldLabel}>
      <span>{label}</span>
      <span className={amountField}>
        <input
          type="number"
          min="1"
          max="10080"
          step="1"
          required
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        />
        <span>min</span>
      </span>
    </label>
  )
}

export default function CreateAuctionForm({
  inventory,
  account,
}: {
  inventory: Awaited<ReturnType<typeof readOwnedNfts>>
  account: Address
}) {
  const [selectedId, setSelectedId] = useState(() => inventory.tokens[0]?.id.toString() ?? '')
  const [biddingMinutes, setBiddingMinutes] = useState('15')
  const [revealMinutes, setRevealMinutes] = useState('5')
  const router = useRouter()
  const transaction = useTransaction(() => router.push('/'))
  const { blocked, busy, run, dismissError } = transaction
  const selected = inventory.tokens.find((token) => token.id.toString() === selectedId)

  const { collection, bond } = inventory

  async function submitListing(tokenId: bigint) {
    const { address, abi } = getAuctionContract()
    const biddingDuration = BigInt(biddingMinutes) * 60n
    const revealDuration = BigInt(revealMinutes) * 60n
    const [approved, approvedForAll] = await Promise.all([
      publicClient.readContract({
        address: collection,
        abi: collectionAbi,
        functionName: 'getApproved',
        args: [tokenId],
      }),
      publicClient.readContract({
        address: collection,
        abi: collectionAbi,
        functionName: 'isApprovedForAll',
        args: [account, address],
      }),
    ])
    if (!approvedForAll && !isAddressEqual(approved, address)) {
      const approval = encodeFunctionData({
        abi: collectionAbi,
        functionName: 'approve',
        args: [address, tokenId],
      })
      const broadcast = await sendContractTransaction(account, collection, approval)
      const approvalResult = await checkContractTransaction(broadcast.hash, 45000)
      if (approvalResult.replaced || approvalResult.receipt.status !== 'success') {
        throw new Error('NFT approval failed')
      }
    }
    const data = encodeFunctionData({
      abi,
      functionName: 'createAuction',
      args: [tokenId, biddingDuration, revealDuration],
    })
    return sendContractTransaction(account, address, data)
  }

  async function createAuction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    const tokenId = selected.id
    await run(() => submitListing(tokenId))
  }

  if (!inventory.tokens.length) {
    return <p className={emptyPanel}>No NFTs available to list in this wallet</p>
  }

  return (
    <div className="grid grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] items-start gap-[clamp(30px,5vw,68px)] max-[650px]:grid-cols-1 max-[650px]:gap-24">
      <form
        className="grid gap-18"
        onChange={dismissError}
        onSubmit={(event) => void createAuction(event)}
      >
        <label className={fieldLabel}>
          <span>NFT to auction</span>
          <select
            required
            value={selected?.id.toString() ?? ''}
            className="min-h-44 min-w-0 w-full rounded-[8px] border border-line bg-surface px-10 py-8 text-ink"
            onChange={(event) => {
              setSelectedId(event.target.value)
            }}
            disabled={blocked}
          >
            {!selected && (
              <option disabled value="">
                Choose an NFT
              </option>
            )}
            {inventory.tokens.map((token) => (
              <option key={token.id.toString()} value={token.id.toString()}>
                {token.name}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-14">
          <WindowInput
            label="Bidding window"
            value={biddingMinutes}
            disabled={blocked}
            onChange={setBiddingMinutes}
          />
          <WindowInput
            label="Reveal window"
            value={revealMinutes}
            disabled={blocked}
            onChange={setRevealMinutes}
          />
        </div>
        <dl className="text-[14px]">
          <div className="flex items-start justify-between gap-16 border-b border-line py-11">
            <dt className="text-muted">Fixed bond per bidder</dt>
            <dd className="text-right wrap-anywhere">{formatEther(bond)} ETH</dd>
          </div>
        </dl>
        <p className={auctionNote}>
          The contract holds your NFT until the winner claims it. If no one reveals a bid, you can
          take it back
        </p>
        <button
          className={`${primaryButton} h-46 w-full`}
          type="submit"
          disabled={blocked || !selected}
        >
          {busy === 'sending' ? 'Confirm in wallet' : 'Create auction'}
        </button>
        <TransactionFeedback transaction={transaction} />
      </form>
      {selected && (
        <aside className="grid min-w-0 gap-16" aria-label="NFT preview">
          <AuctionArtwork nft={selected} aboveFold />
          <h2 className="font-serif text-[34px] leading-[1.1] font-normal tracking-[-.045em] wrap-anywhere">
            {selected.name}
          </h2>
          {selected.description && (
            <p className="text-[16px] wrap-anywhere text-muted">{selected.description}</p>
          )}
        </aside>
      )}
    </div>
  )
}
