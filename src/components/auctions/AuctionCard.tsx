import { ArrowRight } from 'iconoir-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { formatEther, zeroAddress } from 'viem'
import { getAuctionPhase, type Auction } from '@/utils/auctions/readAuctions'
import AuctionArtwork, { featuredArtworkSizes } from './AuctionArtwork'
import AuctionCountdown from './AuctionCountdown'
import AuctionStatus from './AuctionStatus'

export default function AuctionCard({
  auction,
  featured = false,
  wide = false,
  showPhase = true,
  controls,
}: {
  auction: Auction
  featured?: boolean
  wide?: boolean
  showPhase?: boolean
  controls?: ReactNode
}) {
  const phase = getAuctionPhase(auction)
  const isLive = phase === 'commit' || phase === 'reveal'
  const result =
    phase === 'ended'
      ? auction.winner === zeroAddress
        ? 'No winning bid'
        : `Sold for ${formatEther(auction.winningBid)} ETH`
      : undefined
  const href = `/auctions/${auction.id}`
  const label = `View ${auction.nft.name}`
  const title = `wrap-anywhere font-serif font-normal leading-[1.1] tracking-[-.045em] ${
    featured ? 'text-[clamp(32px,5vw,56px)]' : 'text-[clamp(20px,2.4vw,26px)]'
  }`
  const layout = `grid min-w-0 rounded-sm ${
    featured
      ? wide
        ? 'grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] items-center gap-[clamp(18px,4vw,48px)] max-[650px]:grid-cols-1'
        : 'gap-18'
      : 'grid-cols-[minmax(82px,128px)_minmax(0,1fr)] items-center gap-14 max-[900px]:grid-cols-[minmax(72px,94px)_minmax(0,1fr)] max-[650px]:grid-cols-[minmax(88px,108px)_minmax(0,1fr)]'
  }`
  const contents = (
    <>
      <AuctionArtwork
        nft={auction.nft}
        aboveFold={featured}
        sizes={featured ? featuredArtworkSizes : '144px'}
        showFallbackLabel={featured}
        className={featured ? 'aspect-[1.65] rounded-sm' : 'aspect-3/2 rounded-sm'}
      />
      <div
        className={`grid min-w-0 content-center ${wide ? 'gap-12' : featured ? 'gap-8' : 'gap-5'}`}
      >
        {(showPhase || isLive || controls) && (
          <div
            className={`flex flex-wrap items-center justify-start text-[13px] text-muted ${featured ? 'gap-12' : 'gap-10'}`}
          >
            {showPhase && <AuctionStatus phase={phase} compact />}
            {isLive && (
              <span>
                <AuctionCountdown auction={auction} /> left
              </span>
            )}
            {controls}
          </div>
        )}
        <div className="flex items-start justify-between gap-10">
          {featured ? (
            <h2
              className={`${title} group-hover:underline group-hover:decoration-1 group-hover:underline-offset-[.15em]`}
            >
              {controls ? (
                <Link
                  className="after:absolute after:inset-0 hover:underline hover:decoration-1 hover:underline-offset-[.15em]"
                  href={href}
                  aria-label={label}
                >
                  {auction.nft.name}
                </Link>
              ) : (
                auction.nft.name
              )}
            </h2>
          ) : (
            <span className={title}>{auction.nft.name}</span>
          )}
          {!featured && <ArrowRight className="mt-4 shrink-0" width={17} height={17} aria-hidden />}
        </div>
        {featured && auction.nft.description && (
          <p className="max-w-[59ch] text-[15px] text-muted">{auction.nft.description}</p>
        )}
        {(result || featured) && (
          <div
            className={`flex flex-wrap justify-between gap-10 ${featured ? 'mt-4' : ''} ${wide ? 'flex-col items-start max-[650px]:flex-row max-[650px]:items-center' : 'items-center'}`}
          >
            {result && <p className="text-[14px] text-muted">{result}</p>}
            {featured && (
              <span className="ms-auto inline-flex items-center gap-7 text-[14px] font-semibold">
                View auction <ArrowRight width={18} height={18} aria-hidden />
              </span>
            )}
          </div>
        )}
      </div>
    </>
  )

  return (
    <article>
      {controls ? (
        <div className={`relative ${layout}`}>{contents}</div>
      ) : (
        <Link href={href} className={`group ${layout}`} aria-label={label}>
          {contents}
        </Link>
      )}
    </article>
  )
}
