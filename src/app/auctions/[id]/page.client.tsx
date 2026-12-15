'use client'

import { useCallback } from 'react'
import { ArrowLeft } from 'iconoir-react'
import Link from 'next/link'
import ErrorNotice from '@/components/ErrorNotice'
import Loading from '@/components/Loading'
import AuctionActivity from '@/components/auctions/AuctionActivity'
import AuctionArtwork from '@/components/auctions/AuctionArtwork'
import AuctionTerms from '@/components/auctions/AuctionTerms'
import { auctionAddress } from '@/utils/auctions/contracts'
import {
  nextAuctionPoll,
  readAuctionDetails,
  type AuctionDetails,
} from '@/utils/auctions/readAuctions'
import { useAuctionQuery } from '@/utils/auctions/useAuctionQuery'
import { useWallet } from '@/utils/auctions/walletContext'
import { backLink, detailPageShell, emptyPanel, outlineButton } from '@/utils/styles'

function nextPoll({ auction }: AuctionDetails) {
  return nextAuctionPoll([auction], 3200)
}

export default function AuctionPage({ id }: { id: string }) {
  const { account } = useWallet()
  const load = useCallback(() => readAuctionDetails(BigInt(id), account), [id, account])
  const { data, error, missing, refresh } = useAuctionQuery(load, !!auctionAddress, nextPoll)

  return (
    <main className={detailPageShell}>
      {!missing && (
        <Link href="/" className={backLink}>
          <ArrowLeft width={17} height={17} aria-hidden /> All auctions
        </Link>
      )}
      {!auctionAddress && <p className={emptyPanel}>Auctions are currently unavailable.</p>}
      {!!auctionAddress && !data && !error && !missing && (
        <Loading onRetry={refresh} label="Loading auction" />
      )}
      {error && !missing && (
        <div className={data ? 'mb-12' : undefined}>
          <ErrorNotice message={error} onRetry={refresh} />
        </div>
      )}
      {missing && (
        <div className={emptyPanel}>
          <h1 className="font-serif text-[clamp(30px,5vw,48px)] leading-[1.1] font-normal tracking-[-.045em] wrap-anywhere">
            Auction not found
          </h1>
          <Link href="/" className={`${outlineButton} mt-8`}>
            Browse auctions
          </Link>
        </div>
      )}
      {data && (
        <AuctionTerms key={`${id}:${account ?? ''}`} details={data} refresh={refresh}>
          <figure className="grid min-w-0 gap-16 min-[651px]:col-start-1 min-[651px]:row-span-2 min-[651px]:row-start-1">
            <AuctionArtwork
              nft={data.auction.nft}
              aboveFold
              className="aspect-3/2 rounded-xl max-[650px]:aspect-[1.7]"
            />
            {(data.auction.nft.description || data.auction.nft.source) && (
              <figcaption className="text-[16px] wrap-anywhere text-muted">
                {data.auction.nft.description}
                {data.auction.nft.source && (
                  <a
                    className="mt-6 block w-fit text-[13px] text-accent-ink underline underline-offset-3"
                    href={data.auction.nft.source}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View original
                  </a>
                )}
              </figcaption>
            )}
          </figure>
        </AuctionTerms>
      )}
      {data && <AuctionActivity auction={data.auction} />}
    </main>
  )
}
