'use client'

import { useState } from 'react'
import { ArrowRight } from 'iconoir-react'
import Link from 'next/link'
import { formatEther, zeroAddress } from 'viem'
import type { MyAuction } from '@/utils/auctions/readMyAuctions'
import { emptyPanel } from '@/utils/styles'
import AuctionArtwork from './AuctionArtwork'
import AuctionCountdown from './AuctionCountdown'
import AuctionStatus from './AuctionStatus'

const views = ['All', 'Bids', 'Listings', 'Won', 'To do'] as const
type View = (typeof views)[number]

function participationLabel({ auction, phase, seller, won, bidAmount }: MyAuction) {
  if (seller) {
    if (!auction.finalized) return 'Your listing'
    return auction.winner === zeroAddress
      ? 'Unsold'
      : `Sold for ${formatEther(auction.winningBid)} ETH`
  }
  if (won) return `Won for ${formatEther(auction.winningBid)} ETH`
  if (bidAmount) return `You bid ${formatEther(bidAmount)} ETH`
  return phase === 'commit' || phase === 'reveal' ? 'Sealed bid' : 'Missed reveal'
}

function MyAuctionRow({ entry }: { entry: MyAuction }) {
  const { auction, phase, seller, needsReveal, canClaim, claimable, needsAction } = entry
  const actions = []
  if (needsReveal) actions.push('Reveal bid')
  if (phase === 'finalize') actions.push('Finalize auction')
  if (canClaim) actions.push(seller ? 'Reclaim NFT' : 'Claim NFT')
  if (claimable) actions.push(`Withdraw ${formatEther(claimable)} ETH`)

  return (
    <li>
      <Link
        href={`/auctions/${auction.id}`}
        className="group grid grid-cols-[112px_minmax(0,1fr)_fit-content(40%)_17px] items-center gap-x-18 gap-y-6 py-16 wrap-anywhere max-[650px]:grid-cols-[72px_minmax(0,1fr)_17px] max-[650px]:gap-x-10"
      >
        <AuctionArtwork
          nft={auction.nft}
          sizes="112px"
          showFallbackLabel={false}
          className="aspect-3/2 rounded-sm max-[650px]:aspect-square"
        />
        <div className="grid min-w-0 gap-4">
          <div className="flex flex-wrap items-center gap-x-10 text-[13px] text-muted">
            <AuctionStatus phase={phase} compact />
            {(phase === 'commit' || phase === 'reveal') && (
              <span>
                <AuctionCountdown auction={auction} /> left
              </span>
            )}
          </div>
          <h2 className="font-serif text-[clamp(20px,2.4vw,26px)] leading-[1.15] font-normal tracking-[-.035em] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-[.15em]">
            {auction.nft.name}
          </h2>
          <p className="text-[14px] text-muted">{participationLabel(entry)}</p>
        </div>
        {needsAction && (
          <span className="flex flex-wrap justify-end gap-x-14 gap-y-4 text-[14px] font-semibold text-accent-ink max-[650px]:col-start-2 max-[650px]:row-start-2 max-[650px]:justify-start">
            {actions.map((action) => (
              <span className={needsReveal ? 'text-urgency' : undefined} key={action}>
                {action}
              </span>
            ))}
          </span>
        )}
        <ArrowRight className="col-start-[-2] row-start-1" width={17} height={17} aria-hidden />
      </Link>
    </li>
  )
}

export default function MyAuctionList({ entries }: { entries: MyAuction[] }) {
  const [view, setView] = useState<View>('All')
  const groups = {
    All: entries,
    Bids: entries.filter((entry) => !entry.seller),
    Listings: entries.filter((entry) => entry.seller),
    Won: entries.filter((entry) => entry.won),
    'To do': entries.filter((entry) => entry.needsAction),
  }
  const visible = groups[view]

  return (
    <>
      <div
        role="group"
        aria-label="Filter my auctions"
        className="flex flex-wrap gap-x-24 border-b border-line max-[650px]:gap-x-14"
      >
        {views.map((label) => (
          <button
            key={label}
            type="button"
            className="min-h-40 border-b-2 border-transparent pb-8 text-[15px] font-medium text-muted hover:text-ink aria-pressed:border-ink aria-pressed:text-ink"
            aria-pressed={view === label}
            onClick={() => setView(label)}
          >
            {label} <span className="text-[13px] tabular-nums">{groups[label].length}</span>
          </button>
        ))}
      </div>
      {visible.length ? (
        <ul className="divide-y divide-line">
          {visible.map((entry) => (
            <MyAuctionRow key={entry.auction.id} entry={entry} />
          ))}
        </ul>
      ) : (
        <p className={`${emptyPanel} mt-18`}>
          {view === 'To do' ? 'Nothing pending.' : 'No auctions in this view.'}
        </p>
      )}
    </>
  )
}
