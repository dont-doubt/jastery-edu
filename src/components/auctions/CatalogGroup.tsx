'use client'

import { NavArrowDown } from 'iconoir-react'
import { useState } from 'react'
import { phaseLabels } from '@/utils/auctions/auctionDisplay'
import type { Auction, AuctionPhase } from '@/utils/auctions/readAuctions'
import { textButton } from '@/utils/styles'
import AuctionCard from './AuctionCard'
import { phaseHeadingStyles } from './AuctionStatus'

const previewSize: Record<AuctionPhase, number> = {
  commit: 5,
  reveal: 3,
  finalize: 2,
  ended: 6,
}

export default function CatalogGroup({
  auctions,
  phase,
  separated = false,
}: {
  auctions: Auction[]
  phase: AuctionPhase
  separated?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const limit = previewSize[phase]
  const remaining = auctions.length - limit

  return (
    <div className={`grid min-w-0 gap-12 ${separated ? 'border-t border-line pt-15' : ''}`}>
      {phase !== 'ended' && (
        <h3
          className={`flex items-center gap-8 text-[14px] font-[650] leading-[1.35] before:h-2 before:w-14 before:shrink-0 before:content-[''] ${phaseHeadingStyles[phase]}`}
        >
          {phaseLabels[phase]}
        </h3>
      )}
      {(expanded ? auctions : auctions.slice(0, limit)).map((auction) => (
        <AuctionCard key={auction.id.toString()} auction={auction} showPhase={false} />
      ))}
      {remaining > 0 && (
        <button
          type="button"
          className={textButton}
          aria-expanded={expanded}
          aria-label={`${expanded ? 'Show fewer' : `Show ${remaining} more`} in ${phaseLabels[phase]}`}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Show fewer' : `Show ${remaining} more`}{' '}
          <NavArrowDown
            className={expanded ? 'rotate-180' : undefined}
            width={14}
            height={14}
            aria-hidden
          />
        </button>
      )}
    </div>
  )
}
