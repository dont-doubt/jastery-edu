'use client'

import { CheckCircle, Key, Lock } from 'iconoir-react'
import { useId, useState } from 'react'
import { formatEther, zeroAddress } from 'viem'
import { auctionNote } from '@/utils/styles'
import { formatAuctionTime, localAuctionTime } from '@/utils/auctions/auctionDisplay'
import type { AuctionDetails, AuctionPhase } from '@/utils/auctions/readAuctions'

const steps = [
  { id: 'commit', label: 'Bidding', Icon: Lock },
  { id: 'reveal', label: 'Reveal', Icon: Key },
  { id: 'result', label: 'Result', Icon: CheckCircle },
] as const

type Step = (typeof steps)[number]['id']

function revealSummary(total: bigint, revealed: bigint) {
  if (!total) return 'No bids'
  if (!revealed) return 'No bids revealed'
  if (total === 1n) return '1 of 1 bids revealed'
  return `${revealed} of ${total} bids revealed`
}

export default function AuctionTimeline({
  details,
  phase,
}: {
  details: AuctionDetails
  phase: AuctionPhase
}) {
  const panelId = useId()
  const current = phase === 'commit' || phase === 'reveal' ? phase : 'result'
  const currentIndex = steps.findIndex(({ id }) => id === current)
  const [preview, setPreview] = useState<{ phase: AuctionPhase; step: Step }>()
  const selected = preview?.phase === phase ? preview.step : current
  const { auction } = details

  const bidding = {
    description:
      phase === 'commit'
        ? 'One sealed bid per wallet. Sellers can’t bid on their own lots'
        : `${auction.commitmentCount} sealed ${auction.commitmentCount === 1n ? 'bid' : 'bids'}`,
    timing: `${phase === 'commit' ? 'Closes' : 'Closed'} ${formatAuctionTime(localAuctionTime(auction.biddingEndsAt, auction))}`,
  }
  const reveal = {
    description:
      phase === 'commit' || phase === 'reveal'
        ? 'Bidders lose their bond if they miss the deadline'
        : revealSummary(auction.commitmentCount, auction.revealCount),
    timing: `${phase === 'commit' || phase === 'reveal' ? 'Closes' : 'Closed'} ${formatAuctionTime(localAuctionTime(auction.revealEndsAt, auction))}`,
  }
  const forfeitedBonds = auction.finalized ? auction.proceeds - auction.winningBid : 0n
  const result = {
    description:
      phase === 'ended'
        ? auction.winner === zeroAddress
          ? `The seller ${auction.nftClaimed ? 'reclaimed' : 'can reclaim'} the NFT`
          : `The winner ${auction.nftClaimed ? 'claimed' : 'can claim'} the NFT`
        : phase === 'finalize'
          ? 'Anyone can finalize this auction'
          : 'The highest revealed bid wins. Ties go to the earlier bid',
    timing:
      phase === 'finalize'
        ? auction.winner === zeroAddress
          ? 'The seller can then reclaim the NFT'
          : 'The winner can then claim the NFT and the seller can withdraw the payment'
        : forfeitedBonds > 0n
          ? `Forfeited bonds add ${formatEther(forfeitedBonds)} ETH to the seller’s payout`
          : undefined,
  }
  const content = { commit: bidding, reveal, result }[selected]

  return (
    <section
      className="min-w-0 min-[651px]:col-start-2 min-[651px]:row-start-2"
      aria-label="Auction stages"
    >
      <ol className="grid list-none grid-cols-3">
        {steps.map(({ id, label, Icon }, index) => (
          <li
            key={id}
            data-past={index < currentIndex}
            className="group/stage relative not-last:after:pointer-events-none not-last:after:absolute not-last:after:top-18 not-last:after:left-[calc(50%+25px)] not-last:after:h-2 not-last:after:w-[calc(100%-50px)] not-last:after:bg-line not-last:after:content-[''] data-[past=true]:not-last:after:bg-accent-line"
          >
            <button
              className="group/step grid min-h-40 w-full justify-items-center gap-7 px-2 pb-4 text-center text-[13px] leading-[1.3] font-semibold text-muted hover:text-ink aria-pressed:text-ink"
              type="button"
              aria-current={current === id ? 'step' : undefined}
              aria-pressed={selected === id}
              aria-controls={panelId}
              onClick={() => setPreview({ phase, step: id })}
            >
              <span className="grid size-38 place-items-center rounded-full bg-subtle text-muted group-data-[past=true]/stage:bg-accent-wash group-data-[past=true]/stage:text-accent-ink group-aria-[current=step]/step:bg-accent group-aria-[current=step]/step:text-on-accent group-aria-pressed/step:outline group-aria-pressed/step:outline-offset-3 group-aria-pressed/step:outline-accent-ink">
                <Icon width={18} height={18} aria-hidden />
              </span>
              {id === 'result' && phase === 'finalize' ? 'Finalize' : label}
            </button>
          </li>
        ))}
      </ol>
      <div id={panelId} className={`${auctionNote} mt-14 grid gap-3`} aria-live="polite">
        <p className="text-ink">{content.description}</p>
        {content.timing && <p className="text-[13px] lining-nums tabular-nums">{content.timing}</p>}
      </div>
    </section>
  )
}
