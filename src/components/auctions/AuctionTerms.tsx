'use client'

import { MorphIcon } from 'morphicons/react'
import type { ReactNode } from 'react'
import { formatEther, isAddressEqual, zeroAddress } from 'viem'
import { formatAddress } from '@/utils/auctions/auctionDisplay'
import { getAuctionPhase, type AuctionDetails } from '@/utils/auctions/readAuctions'
import { useWallet } from '@/utils/auctions/walletContext'
import { clockIcon, hourglassIcon } from '@/utils/morphIcons'
import { actionPanel, auctionNote } from '@/utils/styles'
import WalletButton from '../wallet/WalletButton'
import AuctionCountdown from './AuctionCountdown'
import AuctionSettlement from './AuctionSettlement'
import AuctionStatus from './AuctionStatus'
import AuctionTimeline from './AuctionTimeline'
import BidActions from './BidActions'

export default function AuctionTerms({
  details,
  refresh,
  children,
}: {
  details: AuctionDetails
  refresh: () => void
  children: ReactNode
}) {
  const { account, correctNetwork } = useWallet()
  const { auction, bond } = details
  const phase = getAuctionPhase(auction)
  const seller = account && isAddressEqual(account, auction.seller)
  const deadline = phase === 'commit' ? auction.biddingEndsAt : auction.revealEndsAt
  const timeLeft = deadline - auction.timestamp
  const closingSoon = timeLeft <= 3600n
  const timerColor = closingSoon ? 'text-urgency' : 'text-accent-ink'
  const isLive = phase === 'commit' || phase === 'reveal'
  const showActions = !!account && correctNetwork
  const sold = auction.winner !== zeroAddress
  const connectLabel = {
    commit: 'Connect to bid',
    reveal: 'Connect to reveal',
    finalize: 'Connect to finalize',
    ended: 'Connect wallet to check claims',
  }[phase]

  return (
    <section
      className="grid items-start gap-20 min-[651px]:grid-cols-[minmax(0,1.18fr)_minmax(0,.82fr)] min-[651px]:grid-rows-[auto_1fr] min-[651px]:gap-x-[clamp(30px,5vw,68px)] min-[651px]:gap-y-26"
      aria-labelledby="lot-title"
    >
      <div className="grid min-w-0 gap-12 min-[651px]:col-start-2 min-[651px]:row-start-1 min-[651px]:gap-16">
        <div className="grid gap-8">
          <AuctionStatus phase={phase} />
          <h1
            id="lot-title"
            className="font-serif text-[clamp(38px,5vw,62px)] leading-[1.1] font-normal tracking-[-.045em] wrap-anywhere"
          >
            {auction.nft.name}
          </h1>
          <p className="text-[14px] text-muted">
            Listed by{' '}
            <span className="font-semibold text-ink">{formatAddress(auction.seller)}</span>
          </p>
        </div>
        {isLive && (
          <div className={`flex min-w-0 items-center gap-9 py-4 ${timerColor}`}>
            <MorphIcon
              className="shrink-0"
              icon={closingSoon ? hourglassIcon : clockIcon}
              size={19}
              strokeWidth={1.6}
              reducedMotion="user"
            />
            <p className="text-[14px] text-muted">
              {phase === 'commit' ? 'Bidding closes in' : 'Reveal closes in'}
            </p>
            <strong className="ml-auto text-[17px] leading-[1.3] whitespace-nowrap lining-nums tabular-nums">
              <AuctionCountdown auction={auction} />
            </strong>
          </div>
        )}
        {(phase === 'reveal' || phase === 'finalize') && auction.revealCount > 0n && (
          <p className="text-[14px] text-muted wrap-anywhere">
            Highest revealed bid{' '}
            <strong className="text-ink">{formatEther(auction.winningBid)} ETH</strong>
          </p>
        )}
        {phase === 'finalize' && !sold && (
          <p className="text-[14px] text-muted">No bids revealed</p>
        )}
        {phase === 'ended' && (
          <div className="grid gap-4 py-4">
            {sold && <p className="text-[14px] text-muted">Sold for</p>}
            <p className="font-serif text-[clamp(32px,5vw,48px)] leading-[1.05] tracking-[-.04em] wrap-anywhere">
              {sold ? (
                <>
                  {formatEther(auction.winningBid)}{' '}
                  <span className="text-[.56em] tracking-normal">ETH</span>
                </>
              ) : (
                'No winning bid'
              )}
            </p>
            {sold && (
              <p className="text-[14px] text-muted">
                Won by <strong className="text-ink">{formatAddress(auction.winner)}</strong>
              </p>
            )}
          </div>
        )}
        {!showActions && (
          <div className={actionPanel}>
            {phase === 'commit' && (
              <p className={auctionNote}>
                Pay a {formatEther(bond)} ETH bond now and the balance when you reveal
              </p>
            )}
            <WalletButton connectLabel={connectLabel} primary={phase !== 'ended'} />
          </div>
        )}
        {showActions && isLive && !!seller && <p className="text-[14px]">You listed this lot</p>}
        {showActions && isLive && !seller && (
          <BidActions
            key={details.bid?.commitment}
            details={details}
            account={account}
            phase={phase}
            refresh={refresh}
          />
        )}
        {showActions && !isLive && (
          <AuctionSettlement account={account} details={details} refresh={refresh} />
        )}
      </div>
      {children}
      <AuctionTimeline details={details} phase={phase} />
    </section>
  )
}
